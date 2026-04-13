const binanceClient = require('../binance/client');
const binanceWs = require('../binance/websocket');
const { computeAll } = require('../indicators');
const { analyzeMarket } = require('../ai/claude');
const riskManager = require('./riskManager');
const orderManager = require('./orderManager');
const db = require('../database/supabase');
const config = require('../config');

class TradingBot {
  constructor() {
    this.candles = [];
    this.currentCandle = null;
    this.position = null;
    this.io = null;
    this.analysisInterval = null;
    this.analysisFrequency = 5 * 60 * 1000; // every 5 min on candle close
  }

  setSocketIO(io) {
    this.io = io;
  }

  emit(event, data) {
    if (this.io) {
      this.io.emit(event, data);
    }
  }

  async start() {
    console.log('[Bot] Starting...');
    await orderManager.init();

    const candles = await binanceClient.getKlines(
      config.trading.pair,
      config.trading.candleInterval,
      config.trading.candleLimit
    );

    this.candles = candles.map((c) => ({
      openTime: c[0],
      open: parseFloat(c[1]),
      high: parseFloat(c[2]),
      low: parseFloat(c[3]),
      close: parseFloat(c[4]),
      volume: parseFloat(c[5]),
      closeTime: c[6],
    }));

    const balance = await binanceClient.getBalance('USDT').catch(() => 1000);
    await db.startBot(balance);
    await db.resetDailyPnlIfNeeded();

    const state = await db.getBotState();
    this.position = state.current_position;

    binanceWs.connect();

    binanceWs.on('candle', (kline) => {
      this.currentCandle = kline;
      this.emit('price_update', {
        price: kline.close,
        candle: kline,
        timestamp: Date.now(),
      });

      if (this.position) {
        const check = riskManager.shouldClosePosition(this.position, kline.close);
        if (check.close) {
          this._closePosition(kline.close, check.reason).catch((err) =>
            console.error('[Bot] Close error:', err.message)
          );
        }
      }
    });

    binanceWs.on('candle_closed', (kline) => {
      if (this.candles.length >= config.trading.candleLimit) {
        this.candles.shift();
      }
      this.candles.push(kline);
      this._runAnalysis().catch((err) =>
        console.error('[Bot] Analysis error:', err.message)
      );
    });

    binanceWs.on('error', (err) => {
      this.emit('error', { message: err.message });
    });

    console.log('[Bot] Running');
    this.emit('bot_status', { running: true, timestamp: Date.now() });
  }

  async stop() {
    console.log('[Bot] Stopping...');
    binanceWs.disconnect();
    await db.stopBot();
    this.emit('bot_status', { running: false, timestamp: Date.now() });
    console.log('[Bot] Stopped');
  }

  async _runAnalysis() {
    if (this.candles.length < 30) {
      console.log('[Bot] Not enough candles for analysis');
      return;
    }

    const currentPrice = this.candles[this.candles.length - 1].close;
    const { indicators, signals: indicatorSignals } = computeAll(this.candles);

    const recentTrades = await db.getRecentTrades(5);
    const state = await db.getBotState();
    this.position = state.current_position;

    const aiResult = await analyzeMarket({
      indicators,
      candles: this.candles,
      currentPrice,
      recentTrades,
      position: this.position,
    });

    await db.insertSignal({
      symbol: config.trading.pair,
      signal: aiResult.signal,
      confidence: aiResult.confidence,
      reasoning: aiResult.reasoning,
      indicators: {
        rsi: indicators.rsi,
        macd: indicators.macd,
        bb: indicators.bb ? {
          upper: indicators.bb.upper,
          middle: indicators.bb.middle,
          lower: indicators.bb.lower,
        } : null,
        volume: indicators.volume,
      },
      price: currentPrice,
    });

    this.emit('signal', {
      ...aiResult,
      indicators,
      indicatorSignals,
      price: currentPrice,
      timestamp: Date.now(),
    });

    console.log(`[Bot] Signal: ${aiResult.signal} | Confidence: ${(aiResult.confidence * 100).toFixed(0)}% | Price: $${currentPrice}`);

    const canCheck = riskManager.canTrade(
      state.initial_balance || 1000,
      state.daily_pnl || 0,
      state.initial_balance || 1000,
      aiResult.confidence
    );

    if (!canCheck.allowed) {
      console.log('[Bot] Trade blocked:', canCheck.reasons.join(', '));
      return;
    }

    if (aiResult.signal === 'HOLD') return;

    if (!this.position && (aiResult.signal === 'BUY' || aiResult.signal === 'SELL')) {
      await this._openPosition(aiResult, currentPrice);
    } else if (this.position) {
      const shouldClose =
        (this.position.side === 'BUY' && aiResult.signal === 'SELL') ||
        (this.position.side === 'SELL' && aiResult.signal === 'BUY');

      if (shouldClose) {
        await this._closePosition(currentPrice, 'signal');
      }
    }
  }

  async _openPosition(aiResult, currentPrice) {
    try {
      const position = await orderManager.openPosition(
        aiResult.signal,
        aiResult.confidence,
        aiResult.reasoning,
        currentPrice
      );
      this.position = position;
      this.emit('trade_executed', {
        type: 'OPEN',
        position,
        timestamp: Date.now(),
      });
      console.log(`[Bot] Opened ${position.side} position @ $${position.entryPrice}`);
    } catch (err) {
      console.error('[Bot] Open position error:', err.message);
      this.emit('error', { message: `Erro ao abrir posição: ${err.message}` });
    }
  }

  async _closePosition(currentPrice, reason) {
    if (!this.position) return;
    try {
      const result = await orderManager.closePosition(this.position, currentPrice, reason);
      this.emit('trade_executed', {
        type: 'CLOSE',
        result,
        timestamp: Date.now(),
      });
      console.log(`[Bot] Closed position | PnL: $${result.pnl.toFixed(2)} | Reason: ${reason}`);
      this.position = null;
    } catch (err) {
      console.error('[Bot] Close position error:', err.message);
    }
  }

  async getStatus() {
    const state = await db.getBotState().catch(() => ({
      is_running: false,
      daily_pnl: 0,
      total_pnl: 0,
    }));

    const currentPrice = this.candles.length > 0
      ? this.candles[this.candles.length - 1].close
      : null;

    let unrealizedPnl = null;
    if (this.position && currentPrice) {
      unrealizedPnl = riskManager.calculatePnL(
        { side: this.position.side, price: this.position.entryPrice, quantity: this.position.quantity },
        currentPrice
      );
    }

    return {
      running: state.is_running,
      position: this.position,
      currentPrice,
      dailyPnl: state.daily_pnl,
      totalPnl: state.total_pnl,
      unrealizedPnl,
    };
  }
}

module.exports = new TradingBot();

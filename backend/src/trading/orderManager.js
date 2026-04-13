const binanceClient = require('../binance/client');
const riskManager = require('./riskManager');
const db = require('../database/supabase');
const config = require('../config');

class OrderManager {
  constructor() {
    this.symbol = config.trading.pair;
    this.minQty = null;
  }

  async init() {
    this.minQty = await binanceClient.getMinQty(this.symbol);
    console.log(`[Orders] Min quantity for ${this.symbol}: ${this.minQty}`);
  }

  async openPosition(signal, confidence, reasoning, currentPrice) {
    const usdtBalance = await binanceClient.getBalance('USDT');
    const stopLoss = riskManager.calculateStopLoss(currentPrice, signal);
    const takeProfit = riskManager.calculateTakeProfit(currentPrice, signal);

    let quantity = riskManager.calculatePositionSize(usdtBalance, currentPrice, stopLoss);
    quantity = Math.max(quantity, this.minQty || 0.0001);
    quantity = parseFloat(quantity.toFixed(5));

    const validation = riskManager.validateOrder(quantity, currentPrice, usdtBalance);
    if (!validation.valid) {
      throw new Error(`Order validation failed: ${validation.errors.join(', ')}`);
    }

    console.log(`[Orders] Opening ${signal} @ $${currentPrice} | qty: ${quantity} | SL: $${stopLoss.toFixed(2)} | TP: $${takeProfit.toFixed(2)}`);

    let binanceOrderId = null;
    let executedPrice = currentPrice;

    if (config.binance.apiKey && config.binance.apiKey !== 'sua_chave_aqui') {
      try {
        const order = await binanceClient.createMarketOrder(this.symbol, signal, quantity);
        binanceOrderId = order.orderId;
        executedPrice = parseFloat(order.fills?.[0]?.price || currentPrice);
      } catch (err) {
        console.error('[Orders] Binance order error:', err.message);
        throw err;
      }
    } else {
      console.log('[Orders] PAPER TRADING MODE - no real order placed');
    }

    const trade = await db.insertTrade({
      symbol: this.symbol,
      side: signal,
      quantity,
      price: executedPrice,
      total: quantity * executedPrice,
      binance_order_id: binanceOrderId,
      status: 'OPEN',
      signal_confidence: confidence,
      signal_reasoning: reasoning,
      stop_loss: stopLoss,
      take_profit: takeProfit,
    });

    const position = {
      tradeId: trade?.id,
      side: signal,
      entryPrice: executedPrice,
      quantity,
      stopLoss,
      takeProfit,
      openTime: Date.now(),
    };

    await db.updatePosition(position);
    return position;
  }

  async closePosition(position, currentPrice, reason = 'signal') {
    const closeSide = position.side === 'BUY' ? 'SELL' : 'BUY';
    const { quantity } = position;

    console.log(`[Orders] Closing position ${closeSide} @ $${currentPrice} | reason: ${reason}`);

    let binanceOrderId = null;
    let executedPrice = currentPrice;

    if (config.binance.apiKey && config.binance.apiKey !== 'sua_chave_aqui') {
      try {
        const order = await binanceClient.createMarketOrder(this.symbol, closeSide, quantity);
        binanceOrderId = order.orderId;
        executedPrice = parseFloat(order.fills?.[0]?.price || currentPrice);
      } catch (err) {
        console.error('[Orders] Binance close order error:', err.message);
        throw err;
      }
    } else {
      console.log('[Orders] PAPER TRADING MODE - no real close order placed');
    }

    const pnl = riskManager.calculatePnL(
      { side: position.side, price: position.entryPrice, quantity },
      executedPrice
    );

    await db.updateTradeClose(position.tradeId, executedPrice, pnl, reason);
    await db.updateDailyPnl(pnl);
    await db.clearPosition();

    return { closeSide, price: executedPrice, pnl, reason };
  }
}

module.exports = new OrderManager();

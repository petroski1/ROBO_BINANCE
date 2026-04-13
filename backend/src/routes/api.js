const express = require('express');
const router = express.Router();
const bot = require('../trading/bot');
const db = require('../database/supabase');
const binanceClient = require('../binance/client');
const config = require('../config');

router.get('/status', async (req, res) => {
  try {
    const status = await bot.getStatus();
    res.json({ ok: true, ...status });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/bot/start', async (req, res) => {
  try {
    const state = await db.getBotState();
    if (state.is_running) {
      return res.json({ ok: true, message: 'Bot já está rodando' });
    }
    await bot.start();
    res.json({ ok: true, message: 'Bot iniciado com sucesso' });
  } catch (err) {
    console.error('[API] Start bot error:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post('/bot/stop', async (req, res) => {
  try {
    await bot.stop();
    res.json({ ok: true, message: 'Bot parado com sucesso' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get('/trades', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const trades = await db.getRecentTrades(limit);
    res.json({ ok: true, trades });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get('/signals', async (req, res) => {
  try {
    const signals = await db.getRecentSignals(20);
    res.json({ ok: true, signals });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get('/balance', async (req, res) => {
  try {
    const usdt = await binanceClient.getBalance('USDT');
    const btc = await binanceClient.getBalance('BTC');
    const price = await binanceClient.getPrice(config.trading.pair);
    res.json({ ok: true, balance: { usdt, btc, btcInUsdt: btc * price, total: usdt + btc * price } });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message, balance: { usdt: 0, btc: 0, total: 0 } });
  }
});

router.get('/price', async (req, res) => {
  try {
    const price = await binanceClient.getPrice(config.trading.pair);
    res.json({ ok: true, price, symbol: config.trading.pair });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get('/config', (req, res) => {
  res.json({
    ok: true,
    config: {
      tradingPair: config.trading.pair,
      maxRiskPerTrade: config.trading.maxRiskPerTrade,
      maxDailyLoss: config.trading.maxDailyLoss,
      testnet: config.binance.testnet,
      candleInterval: config.trading.candleInterval,
    },
  });
});

module.exports = router;

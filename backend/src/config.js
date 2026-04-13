require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

module.exports = {
  binance: {
    apiKey: process.env.BINANCE_API_KEY || '',
    secret: process.env.BINANCE_SECRET || '',
    testnet: process.env.BINANCE_TESTNET !== 'false',
    get baseUrl() {
      return this.testnet
        ? 'https://testnet.binance.vision/api/v3'
        : 'https://api.binance.com/api/v3';
    },
    get wsUrl() {
      return this.testnet
        ? 'wss://testnet.binance.vision/ws'
        : 'wss://stream.binance.com:9443/ws';
    },
  },
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY || '',
  },
  supabase: {
    url: process.env.SUPABASE_URL || '',
    key: process.env.SUPABASE_KEY || '',
  },
  trading: {
    pair: process.env.TRADING_PAIR || 'BTCUSDT',
    maxRiskPerTrade: parseFloat(process.env.MAX_RISK_PER_TRADE) || 0.02,
    maxDailyLoss: parseFloat(process.env.MAX_DAILY_LOSS) || 0.05,
    candleInterval: '5m',
    candleLimit: 100,
    stopLossPercent: 0.015,
    takeProfitPercent: 0.03,
  },
  server: {
    port: parseInt(process.env.PORT) || 3001,
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  },
};

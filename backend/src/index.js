require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const config = require('./config');
const apiRoutes = require('./routes/api');
const bot = require('./trading/bot');
const db = require('./database/supabase');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: [config.server.frontendUrl, 'http://localhost:3000'],
    methods: ['GET', 'POST'],
  },
});

app.use(cors({ origin: [config.server.frontendUrl, 'http://localhost:3000'] }));
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.use('/api', apiRoutes);

io.on('connection', async (socket) => {
  console.log(`[WS] Client connected: ${socket.id}`);

  try {
    const status = await bot.getStatus();
    socket.emit('bot_status', { running: status.running, timestamp: Date.now() });

    const trades = await db.getRecentTrades(10);
    socket.emit('trades_history', trades);

    const signals = await db.getRecentSignals(5);
    socket.emit('signals_history', signals);
  } catch (err) {
    console.error('[WS] Init error:', err.message);
  }

  socket.on('start_bot', async () => {
    try {
      const state = await db.getBotState();
      if (!state.is_running) {
        await bot.start();
      }
      socket.emit('bot_status', { running: true, timestamp: Date.now() });
    } catch (err) {
      socket.emit('error', { message: err.message });
    }
  });

  socket.on('stop_bot', async () => {
    try {
      await bot.stop();
      socket.emit('bot_status', { running: false, timestamp: Date.now() });
    } catch (err) {
      socket.emit('error', { message: err.message });
    }
  });

  socket.on('disconnect', () => {
    console.log(`[WS] Client disconnected: ${socket.id}`);
  });
});

bot.setSocketIO(io);

const PORT = config.server.port;
server.listen(PORT, async () => {
  console.log(`\n🤖 ROBO BINANCE Backend`);
  console.log(`📡 Server: http://localhost:${PORT}`);
  console.log(`🔐 Testnet: ${config.binance.testnet}`);
  console.log(`📈 Par: ${config.trading.pair}`);
  console.log(`⚠️  Risco máximo/trade: ${config.trading.maxRiskPerTrade * 100}%`);
  console.log(`🛑 Perda diária máxima: ${config.trading.maxDailyLoss * 100}%\n`);

  try {
    const state = await db.getBotState();
    if (state?.is_running) {
      console.log('[Bot] Resuming previous session...');
      await bot.start();
    }
  } catch (err) {
    console.log('[DB] Supabase not configured - running without persistence');
  }
});

process.on('SIGTERM', async () => {
  console.log('[Server] Shutting down...');
  await bot.stop().catch(() => {});
  server.close(() => process.exit(0));
});

process.on('SIGINT', async () => {
  console.log('[Server] Shutting down...');
  await bot.stop().catch(() => {});
  server.close(() => process.exit(0));
});

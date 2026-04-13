const WebSocket = require('ws');
const config = require('../config');

class BinanceWebSocket {
  constructor() {
    this.ws = null;
    this.symbol = config.trading.pair.toLowerCase();
    this.interval = config.trading.candleInterval;
    this.listeners = new Map();
    this.reconnectDelay = 2000;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.isRunning = false;
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  emit(event, data) {
    const cbs = this.listeners.get(event) || [];
    cbs.forEach((cb) => cb(data));
  }

  connect() {
    if (this.isRunning) return;
    this.isRunning = true;
    this._connect();
  }

  _connect() {
    const streamUrl = `${config.binance.wsUrl}/${this.symbol}@kline_${this.interval}`;
    console.log(`[WS] Connecting to ${streamUrl}`);

    this.ws = new WebSocket(streamUrl);

    this.ws.on('open', () => {
      console.log('[WS] Connected to Binance stream');
      this.reconnectAttempts = 0;
      this.emit('connected', {});
    });

    this.ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        if (msg.e === 'kline') {
          const kline = this._parseKline(msg.k);
          this.emit('candle', kline);
          if (msg.k.x) {
            this.emit('candle_closed', kline);
          }
        }
      } catch (err) {
        console.error('[WS] Parse error:', err.message);
      }
    });

    this.ws.on('error', (err) => {
      console.error('[WS] Error:', err.message);
      this.emit('error', err);
    });

    this.ws.on('close', () => {
      console.warn('[WS] Connection closed');
      this.emit('disconnected', {});
      if (this.isRunning) {
        this._scheduleReconnect();
      }
    });
  }

  _parseKline(k) {
    return {
      openTime: k.t,
      open: parseFloat(k.o),
      high: parseFloat(k.h),
      low: parseFloat(k.l),
      close: parseFloat(k.c),
      volume: parseFloat(k.v),
      closeTime: k.T,
      closed: k.x,
    };
  }

  _scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('[WS] Max reconnect attempts reached');
      this.isRunning = false;
      return;
    }
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts);
    this.reconnectAttempts++;
    console.log(`[WS] Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);
    setTimeout(() => this._connect(), delay);
  }

  disconnect() {
    this.isRunning = false;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

module.exports = new BinanceWebSocket();

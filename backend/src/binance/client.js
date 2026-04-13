const axios = require('axios');
const crypto = require('crypto');
const config = require('../config');

class BinanceClient {
  constructor() {
    this.baseUrl = config.binance.baseUrl;
    this.apiKey = config.binance.apiKey;
    this.secret = config.binance.secret;
  }

  _sign(queryString) {
    return crypto
      .createHmac('sha256', this.secret)
      .update(queryString)
      .digest('hex');
  }

  _buildSignedParams(params = {}) {
    const timestamp = Date.now();
    const query = new URLSearchParams({ ...params, timestamp }).toString();
    const signature = this._sign(query);
    return `${query}&signature=${signature}`;
  }

  async _get(path, params = {}, signed = false) {
    const url = `${this.baseUrl}${path}`;
    const headers = { 'X-MBX-APIKEY': this.apiKey };
    const queryString = signed
      ? this._buildSignedParams(params)
      : new URLSearchParams(params).toString();

    const response = await axios.get(`${url}?${queryString}`, { headers });
    return response.data;
  }

  async _post(path, params = {}) {
    const url = `${this.baseUrl}${path}`;
    const headers = {
      'X-MBX-APIKEY': this.apiKey,
      'Content-Type': 'application/x-www-form-urlencoded',
    };
    const body = this._buildSignedParams(params);

    const response = await axios.post(url, body, { headers });
    return response.data;
  }

  async getKlines(symbol, interval, limit = 100) {
    return this._get('/klines', { symbol, interval, limit });
  }

  async getPrice(symbol) {
    const data = await this._get('/ticker/price', { symbol });
    return parseFloat(data.price);
  }

  async getAccount() {
    return this._get('/account', {}, true);
  }

  async getBalance(asset = 'USDT') {
    const account = await this.getAccount();
    const balance = account.balances.find((b) => b.asset === asset);
    return balance ? parseFloat(balance.free) : 0;
  }

  async getOpenOrders(symbol) {
    return this._get('/openOrders', { symbol }, true);
  }

  async createOrder(symbol, side, type, params = {}) {
    return this._post('/order', { symbol, side, type, ...params });
  }

  async createMarketOrder(symbol, side, quantity) {
    return this.createOrder(symbol, side, 'MARKET', {
      quantity: quantity.toFixed(6),
    });
  }

  async createLimitOrder(symbol, side, quantity, price) {
    return this.createOrder(symbol, side, 'LIMIT', {
      quantity: quantity.toFixed(6),
      price: price.toFixed(2),
      timeInForce: 'GTC',
    });
  }

  async cancelOrder(symbol, orderId) {
    const url = `${this.baseUrl}/order`;
    const headers = {
      'X-MBX-APIKEY': this.apiKey,
      'Content-Type': 'application/x-www-form-urlencoded',
    };
    const body = this._buildSignedParams({ symbol, orderId });
    const response = await axios.delete(`${url}?${body}`, { headers });
    return response.data;
  }

  async getExchangeInfo(symbol) {
    const data = await this._get('/exchangeInfo', { symbol });
    return data.symbols[0];
  }

  async getMinQty(symbol) {
    try {
      const info = await this.getExchangeInfo(symbol);
      const lotFilter = info.filters.find((f) => f.filterType === 'LOT_SIZE');
      return lotFilter ? parseFloat(lotFilter.minQty) : 0.0001;
    } catch {
      return 0.0001;
    }
  }
}

module.exports = new BinanceClient();

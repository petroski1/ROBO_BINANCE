const config = require('../config');

class RiskManager {
  constructor() {
    this.maxRiskPerTrade = config.trading.maxRiskPerTrade;
    this.maxDailyLoss = config.trading.maxDailyLoss;
    this.minConfidence = 0.65;
  }

  canTrade(balance, dailyPnl, initialBalance, confidence) {
    const reasons = [];

    if (balance <= 0) {
      reasons.push('Saldo insuficiente');
    }

    if (confidence < this.minConfidence) {
      reasons.push(`Confiança baixa: ${(confidence * 100).toFixed(0)}% (mín: ${this.minConfidence * 100}%)`);
    }

    if (initialBalance && dailyPnl !== null) {
      const dailyLossRatio = Math.abs(Math.min(dailyPnl, 0)) / initialBalance;
      if (dailyPnl < 0 && dailyLossRatio >= this.maxDailyLoss) {
        reasons.push(`Limite de perda diária atingido: ${(dailyLossRatio * 100).toFixed(2)}%`);
      }
    }

    return {
      allowed: reasons.length === 0,
      reasons,
    };
  }

  calculatePositionSize(balance, entryPrice, stopLossPrice) {
    const riskAmount = balance * this.maxRiskPerTrade;
    const priceDiff = Math.abs(entryPrice - stopLossPrice);

    if (priceDiff === 0) return 0;

    const quantity = riskAmount / priceDiff;
    const maxQuantity = (balance * 0.95) / entryPrice;

    return Math.min(quantity, maxQuantity);
  }

  validateOrder(quantity, price, balance) {
    const orderValue = quantity * price;
    const errors = [];

    if (quantity <= 0) errors.push('Quantidade inválida');
    if (orderValue > balance * 0.99) errors.push('Valor da ordem excede saldo disponível');
    if (orderValue < 10) errors.push('Valor mínimo da ordem: $10 USDT');

    return {
      valid: errors.length === 0,
      errors,
      orderValue,
    };
  }

  calculateStopLoss(entryPrice, side) {
    const slPercent = config.trading.stopLossPercent;
    return side === 'BUY'
      ? entryPrice * (1 - slPercent)
      : entryPrice * (1 + slPercent);
  }

  calculateTakeProfit(entryPrice, side) {
    const tpPercent = config.trading.takeProfitPercent;
    return side === 'BUY'
      ? entryPrice * (1 + tpPercent)
      : entryPrice * (1 - tpPercent);
  }

  calculatePnL(trade, currentPrice) {
    const { side, price, quantity } = trade;
    if (side === 'BUY') {
      return (currentPrice - price) * quantity;
    }
    return (price - currentPrice) * quantity;
  }

  shouldClosePosition(position, currentPrice) {
    if (!position) return { close: false, reason: null };

    const { side, entryPrice, stopLoss, takeProfit } = position;

    if (side === 'BUY') {
      if (currentPrice <= stopLoss) return { close: true, reason: 'stop_loss' };
      if (currentPrice >= takeProfit) return { close: true, reason: 'take_profit' };
    } else {
      if (currentPrice >= stopLoss) return { close: true, reason: 'stop_loss' };
      if (currentPrice <= takeProfit) return { close: true, reason: 'take_profit' };
    }

    return { close: false, reason: null };
  }
}

module.exports = new RiskManager();

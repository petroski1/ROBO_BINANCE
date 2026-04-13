const { RSI, MACD, BollingerBands, EMA } = require('technicalindicators');

function calculateRSI(closes, period = 14) {
  if (closes.length < period + 1) return null;
  const results = RSI.calculate({ values: closes, period });
  return results.length > 0 ? results[results.length - 1] : null;
}

function calculateMACD(closes) {
  if (closes.length < 26) return null;
  const results = MACD.calculate({
    values: closes,
    fastPeriod: 12,
    slowPeriod: 26,
    signalPeriod: 9,
    SimpleMAOscillator: false,
    SimpleMASignal: false,
  });
  return results.length > 0 ? results[results.length - 1] : null;
}

function calculateBollingerBands(closes, period = 20) {
  if (closes.length < period) return null;
  const results = BollingerBands.calculate({
    period,
    values: closes,
    stdDev: 2,
  });
  return results.length > 0 ? results[results.length - 1] : null;
}

function calculateEMA(closes, period = 20) {
  if (closes.length < period) return null;
  const results = EMA.calculate({ values: closes, period });
  return results.length > 0 ? results[results.length - 1] : null;
}

function calculateVolumeMetrics(volumes) {
  if (!volumes || volumes.length < 20) return null;
  const recent = volumes.slice(-5);
  const avg = volumes.slice(-20).reduce((a, b) => a + b, 0) / 20;
  const currentVol = recent[recent.length - 1];
  return {
    current: currentVol,
    average: avg,
    ratio: currentVol / avg,
    increasing: currentVol > avg * 1.5,
  };
}

function getIndicatorSignals(indicators) {
  const signals = [];

  if (indicators.rsi !== null) {
    if (indicators.rsi < 30) signals.push({ indicator: 'RSI', signal: 'BUY', strength: 'strong' });
    else if (indicators.rsi < 40) signals.push({ indicator: 'RSI', signal: 'BUY', strength: 'weak' });
    else if (indicators.rsi > 70) signals.push({ indicator: 'RSI', signal: 'SELL', strength: 'strong' });
    else if (indicators.rsi > 60) signals.push({ indicator: 'RSI', signal: 'SELL', strength: 'weak' });
    else signals.push({ indicator: 'RSI', signal: 'HOLD', strength: 'neutral' });
  }

  if (indicators.macd) {
    const { MACD: macdVal, signal, histogram } = indicators.macd;
    if (macdVal > signal && histogram > 0) signals.push({ indicator: 'MACD', signal: 'BUY', strength: histogram > 0.5 ? 'strong' : 'weak' });
    else if (macdVal < signal && histogram < 0) signals.push({ indicator: 'MACD', signal: 'SELL', strength: histogram < -0.5 ? 'strong' : 'weak' });
    else signals.push({ indicator: 'MACD', signal: 'HOLD', strength: 'neutral' });
  }

  if (indicators.bb && indicators.currentPrice) {
    const { upper, lower, middle } = indicators.bb;
    const price = indicators.currentPrice;
    if (price < lower) signals.push({ indicator: 'BB', signal: 'BUY', strength: 'strong' });
    else if (price < middle) signals.push({ indicator: 'BB', signal: 'BUY', strength: 'weak' });
    else if (price > upper) signals.push({ indicator: 'BB', signal: 'SELL', strength: 'strong' });
    else if (price > middle) signals.push({ indicator: 'BB', signal: 'SELL', strength: 'weak' });
    else signals.push({ indicator: 'BB', signal: 'HOLD', strength: 'neutral' });
  }

  return signals;
}

function computeAll(candles) {
  const closes = candles.map((c) => c.close);
  const volumes = candles.map((c) => c.volume);
  const currentPrice = closes[closes.length - 1];

  const rsi = calculateRSI(closes);
  const macd = calculateMACD(closes);
  const bb = calculateBollingerBands(closes);
  const ema20 = calculateEMA(closes, 20);
  const ema50 = calculateEMA(closes, 50);
  const volume = calculateVolumeMetrics(volumes);

  const indicators = { rsi, macd, bb, ema20, ema50, volume, currentPrice };
  const signals = getIndicatorSignals(indicators);

  return { indicators, signals };
}

module.exports = { computeAll, calculateRSI, calculateMACD, calculateBollingerBands };

const Anthropic = require('@anthropic-ai/sdk');
const config = require('../config');

const client = new Anthropic({ apiKey: config.anthropic.apiKey });

const SYSTEM_PROMPT = `You are an expert cryptocurrency trading analyst specializing in Bitcoin (BTC/USDT) technical analysis.

Your role is to analyze market data including technical indicators and provide precise trading signals.

Rules:
1. Only provide signals when there is clear confluence between multiple indicators
2. Always consider risk management - preserve capital is priority
3. Be conservative with SELL signals to avoid false signals in uptrends
4. Factor in volume - signals without volume confirmation are weaker
5. Output MUST be valid JSON with no additional text

Output format (JSON only):
{
  "signal": "BUY" | "SELL" | "HOLD",
  "confidence": 0.0-1.0,
  "reasoning": "brief explanation in Portuguese",
  "stopLoss": number (price level),
  "takeProfit": number (price level),
  "riskReward": number
}`;

async function analyzeMarket(marketData) {
  const { indicators, candles, currentPrice, recentTrades, position } = marketData;

  const lastCandles = candles.slice(-10).map((c) => ({
    time: new Date(c.openTime).toISOString(),
    open: c.open,
    high: c.high,
    low: c.low,
    close: c.close,
    volume: c.volume.toFixed(2),
  }));

  const userMessage = `Analise o mercado BTC/USDT agora:

**Preço atual:** $${currentPrice.toFixed(2)}

**Indicadores Técnicos:**
- RSI (14): ${indicators.rsi ? indicators.rsi.toFixed(2) : 'N/A'}
- MACD: ${indicators.macd ? `${indicators.macd.MACD.toFixed(4)} | Signal: ${indicators.macd.signal.toFixed(4)} | Hist: ${indicators.macd.histogram.toFixed(4)}` : 'N/A'}
- Bollinger Bands: ${indicators.bb ? `Upper: $${indicators.bb.upper.toFixed(2)} | Mid: $${indicators.bb.middle.toFixed(2)} | Lower: $${indicators.bb.lower.toFixed(2)}` : 'N/A'}
- EMA 20: ${indicators.ema20 ? `$${indicators.ema20.toFixed(2)}` : 'N/A'}
- EMA 50: ${indicators.ema50 ? `$${indicators.ema50.toFixed(2)}` : 'N/A'}
- Volume: ${indicators.volume ? `${indicators.volume.ratio.toFixed(2)}x da média` : 'N/A'}

**Últimas 10 velas (5min):**
${JSON.stringify(lastCandles, null, 2)}

**Posição atual:** ${position ? `${position.side} @ $${position.entryPrice}` : 'Sem posição'}

**Últimas operações:** ${recentTrades && recentTrades.length > 0 ? recentTrades.slice(0, 3).map((t) => `${t.side} @ $${t.price} (PnL: ${t.pnl ? t.pnl.toFixed(2) : 'N/A'})`).join(', ') : 'Nenhuma'}

Forneça sua análise em JSON:`;

  try {
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 512,
      system: [
        {
          type: 'text',
          text: SYSTEM_PROMPT,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: [
        {
          role: 'user',
          content: userMessage,
        },
      ],
    });

    const text = response.content[0].text.trim();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('No JSON found in response');
    }
    const result = JSON.parse(jsonMatch[0]);

    return {
      signal: result.signal || 'HOLD',
      confidence: Math.max(0, Math.min(1, result.confidence || 0.5)),
      reasoning: result.reasoning || 'Análise inconclusiva',
      stopLoss: result.stopLoss || currentPrice * 0.985,
      takeProfit: result.takeProfit || currentPrice * 1.03,
      riskReward: result.riskReward || 2.0,
    };
  } catch (err) {
    console.error('[AI] Analysis error:', err.message);
    return {
      signal: 'HOLD',
      confidence: 0,
      reasoning: `Erro na análise: ${err.message}`,
      stopLoss: currentPrice * 0.985,
      takeProfit: currentPrice * 1.03,
      riskReward: 2.0,
    };
  }
}

module.exports = { analyzeMarket };

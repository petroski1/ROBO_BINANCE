'use client';

function Gauge({ label, value, min, max, greenZone, redZone }) {
  const pct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  const isGreen = value <= greenZone[1] && value >= greenZone[0];
  const isRed = value >= redZone[0] && value <= redZone[1];
  const color = isGreen ? '#00d97e' : isRed ? '#ff5252' : '#ffc107';

  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
        <span style={{ color: '#94a3b8', fontSize: 12 }}>{label}</span>
        <span style={{ color, fontSize: 12, fontFamily: 'JetBrains Mono', fontWeight: 700 }}>
          {value?.toFixed(2)}
        </span>
      </div>
      <div style={{ background: '#12121a', borderRadius: 4, height: 6, overflow: 'hidden' }}>
        <div style={{
          width: `${pct}%`,
          height: '100%',
          background: color,
          borderRadius: 4,
          transition: 'width 0.5s ease',
        }} />
      </div>
    </div>
  );
}

function IndicatorRow({ label, value, color = '#e2e8f0', decimals = 4 }) {
  if (value === null || value === undefined) return null;
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #1a1a26' }}>
      <span style={{ color: '#94a3b8', fontSize: 12 }}>{label}</span>
      <span style={{ color, fontSize: 12, fontFamily: 'JetBrains Mono' }}>
        {typeof value === 'number' ? value.toFixed(decimals) : value}
      </span>
    </div>
  );
}

export default function IndicatorsPanel({ indicators, currentSignal }) {
  if (!indicators) {
    return (
      <div style={{ color: '#4a4a6a', fontSize: 13, textAlign: 'center', padding: '40px 0' }}>
        Aguardando dados...
      </div>
    );
  }

  const { rsi, macd, bb, ema20, ema50, volume, currentPrice } = indicators;

  const signalColors = { BUY: '#00d97e', SELL: '#ff5252', HOLD: '#ffc107' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Current Signal */}
      {currentSignal && (
        <div style={{
          background: '#12121a',
          border: `1px solid ${signalColors[currentSignal.signal] || '#2a2a3e'}44`,
          borderRadius: 12,
          padding: 16,
          textAlign: 'center',
        }}>
          <p style={{ color: '#94a3b8', fontSize: 11, marginBottom: 8, textTransform: 'uppercase' }}>Sinal da IA</p>
          <p style={{ fontSize: 28, fontWeight: 900, color: signalColors[currentSignal.signal], marginBottom: 4 }}>
            {currentSignal.signal}
          </p>
          <p style={{ color: '#94a3b8', fontSize: 12 }}>
            Confiança: <span style={{ color: signalColors[currentSignal.signal], fontFamily: 'JetBrains Mono' }}>
              {(currentSignal.confidence * 100).toFixed(0)}%
            </span>
          </p>
          {currentSignal.reasoning && (
            <p style={{ color: '#94a3b8', fontSize: 11, marginTop: 10, lineHeight: 1.5 }}>
              {currentSignal.reasoning}
            </p>
          )}
        </div>
      )}

      {/* RSI */}
      {rsi !== null && rsi !== undefined && (
        <div>
          <h4 style={{ color: '#94a3b8', fontSize: 11, marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>RSI (14)</h4>
          <Gauge
            label="RSI"
            value={rsi}
            min={0}
            max={100}
            greenZone={[0, 35]}
            redZone={[65, 100]}
          />
          <p style={{ fontSize: 11, color: '#4a4a6a' }}>
            {rsi < 30 ? 'Sobrevendido - possível compra' : rsi > 70 ? 'Sobrecomprado - possível venda' : 'Zona neutra'}
          </p>
        </div>
      )}

      {/* MACD */}
      {macd && (
        <div>
          <h4 style={{ color: '#94a3b8', fontSize: 11, marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>MACD (12,26,9)</h4>
          <IndicatorRow label="MACD" value={macd.MACD} color={macd.MACD > macd.signal ? '#00d97e' : '#ff5252'} decimals={4} />
          <IndicatorRow label="Signal" value={macd.signal} color="#4c9de8" decimals={4} />
          <IndicatorRow
            label="Histograma"
            value={macd.histogram}
            color={macd.histogram > 0 ? '#00d97e' : '#ff5252'}
            decimals={4}
          />
        </div>
      )}

      {/* Bollinger Bands */}
      {bb && currentPrice && (
        <div>
          <h4 style={{ color: '#94a3b8', fontSize: 11, marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Bollinger Bands</h4>
          <IndicatorRow label="Superior" value={bb.upper} color="#ff5252" decimals={2} />
          <IndicatorRow label="Média" value={bb.middle} color="#ffc107" decimals={2} />
          <IndicatorRow label="Inferior" value={bb.lower} color="#00d97e" decimals={2} />
          <div style={{ marginTop: 8 }}>
            <p style={{ fontSize: 11, color: '#4a4a6a' }}>
              Preço {currentPrice < bb.lower ? 'abaixo da banda inferior' : currentPrice > bb.upper ? 'acima da banda superior' : 'dentro das bandas'}
            </p>
          </div>
        </div>
      )}

      {/* EMAs */}
      {(ema20 || ema50) && (
        <div>
          <h4 style={{ color: '#94a3b8', fontSize: 11, marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Médias Móveis</h4>
          <IndicatorRow label="EMA 20" value={ema20} color="#4c9de8" decimals={2} />
          <IndicatorRow label="EMA 50" value={ema50} color="#ffc107" decimals={2} />
          {ema20 && ema50 && (
            <p style={{ fontSize: 11, color: '#4a4a6a', marginTop: 6 }}>
              {ema20 > ema50 ? 'Tendência de alta (EMA20 > EMA50)' : 'Tendência de baixa (EMA20 < EMA50)'}
            </p>
          )}
        </div>
      )}

      {/* Volume */}
      {volume && (
        <div>
          <h4 style={{ color: '#94a3b8', fontSize: 11, marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Volume</h4>
          <IndicatorRow
            label="Ratio (atual/média)"
            value={volume.ratio}
            color={volume.ratio > 1.5 ? '#00d97e' : '#94a3b8'}
            decimals={2}
          />
          <p style={{ fontSize: 11, color: '#4a4a6a', marginTop: 4 }}>
            {volume.increasing ? 'Volume acima da média - sinal mais confiável' : 'Volume normal'}
          </p>
        </div>
      )}
    </div>
  );
}

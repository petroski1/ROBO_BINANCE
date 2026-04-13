'use client';

function SignalBadge({ signal }) {
  const colors = {
    BUY: { bg: '#00d97e22', color: '#00d97e', border: '#00d97e44' },
    SELL: { bg: '#ff525222', color: '#ff5252', border: '#ff525244' },
    HOLD: { bg: '#ffc10722', color: '#ffc107', border: '#ffc10744' },
  };
  const c = colors[signal] || colors.HOLD;
  return (
    <span style={{
      background: c.bg,
      color: c.color,
      border: `1px solid ${c.border}`,
      borderRadius: 6,
      padding: '2px 8px',
      fontSize: 11,
      fontWeight: 700,
      fontFamily: 'JetBrains Mono, monospace',
    }}>
      {signal}
    </span>
  );
}

function StatusBadge({ status }) {
  const isOpen = status === 'OPEN';
  const isProfit = status?.includes('TAKE_PROFIT');
  const isLoss = status?.includes('STOP_LOSS');
  const color = isOpen ? '#4c9de8' : isProfit ? '#00d97e' : isLoss ? '#ff5252' : '#94a3b8';
  const label = isOpen ? 'Aberta' : isProfit ? 'TP' : isLoss ? 'SL' : status?.replace('CLOSED_', '') || 'Fechada';
  return (
    <span style={{ color, fontSize: 11, fontFamily: 'JetBrains Mono' }}>{label}</span>
  );
}

export default function TradingHistory({ trades = [], signals = [] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Trades */}
      <div>
        <h3 style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Histórico de Operações
        </h3>
        {trades.length === 0 ? (
          <p style={{ color: '#4a4a6a', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>Nenhuma operação ainda</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {trades.slice(0, 10).map((trade) => (
              <div key={trade.id} style={{
                background: '#12121a',
                border: '1px solid #2a2a3e',
                borderRadius: 10,
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <SignalBadge signal={trade.side} />
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 500, fontFamily: 'JetBrains Mono' }}>
                      ${parseFloat(trade.price).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </p>
                    <p style={{ color: '#94a3b8', fontSize: 11 }}>
                      {parseFloat(trade.quantity).toFixed(5)} BTC
                    </p>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  {trade.pnl !== null && trade.pnl !== undefined ? (
                    <p style={{
                      fontFamily: 'JetBrains Mono',
                      fontSize: 13,
                      fontWeight: 700,
                      color: trade.pnl >= 0 ? '#00d97e' : '#ff5252',
                    }}>
                      {trade.pnl >= 0 ? '+' : ''}${parseFloat(trade.pnl).toFixed(2)}
                    </p>
                  ) : (
                    <StatusBadge status={trade.status} />
                  )}
                  <p style={{ color: '#4a4a6a', fontSize: 10 }}>
                    {new Date(trade.created_at).toLocaleString('pt-BR', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent AI Signals */}
      <div>
        <h3 style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Sinais da IA
        </h3>
        {signals.length === 0 ? (
          <p style={{ color: '#4a4a6a', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>Aguardando análise...</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {signals.slice(0, 8).map((s) => (
              <div key={s.id} style={{
                background: '#12121a',
                border: '1px solid #2a2a3e',
                borderRadius: 10,
                padding: '10px 14px',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <SignalBadge signal={s.signal} />
                    <span style={{ fontFamily: 'JetBrains Mono', fontSize: 12, color: '#94a3b8' }}>
                      {(s.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                  <span style={{ color: '#4a4a6a', fontSize: 10 }}>
                    {new Date(s.created_at).toLocaleString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                {s.reasoning && (
                  <p style={{ color: '#94a3b8', fontSize: 11, lineHeight: 1.5 }}>{s.reasoning}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

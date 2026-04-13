'use client';

import { useState } from 'react';

function StatCard({ label, value, color = '#e2e8f0', prefix = '', suffix = '' }) {
  return (
    <div style={{
      background: '#12121a',
      border: '1px solid #2a2a3e',
      borderRadius: 10,
      padding: '14px 18px',
    }}>
      <p style={{ color: '#94a3b8', fontSize: 11, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</p>
      <p style={{ color, fontSize: 20, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
        {prefix}{value !== null && value !== undefined ? value : '—'}{suffix}
      </p>
    </div>
  );
}

export default function BotControlPanel({ status, onStart, onStop, config: botConfig }) {
  const [loading, setLoading] = useState(false);

  const handleToggle = async () => {
    setLoading(true);
    try {
      if (status?.running) {
        await onStop();
      } else {
        await onStart();
      }
    } finally {
      setLoading(false);
    }
  };

  const dailyPnl = status?.dailyPnl || 0;
  const totalPnl = status?.totalPnl || 0;
  const unrealized = status?.unrealizedPnl;
  const position = status?.position;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Bot Status */}
      <div style={{
        background: '#1a1a26',
        border: `1px solid ${status?.running ? '#00d97e44' : '#2a2a3e'}`,
        borderRadius: 12,
        padding: 20,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: status?.running ? '#00d97e' : '#666',
              boxShadow: status?.running ? '0 0 8px #00d97e' : 'none',
            }} className={status?.running ? 'pulse-green' : ''} />
            <span style={{ fontWeight: 600, fontSize: 15 }}>
              {status?.running ? 'Bot Ativo' : 'Bot Parado'}
            </span>
          </div>
          <div style={{
            fontSize: 11,
            color: '#94a3b8',
            background: '#12121a',
            padding: '4px 10px',
            borderRadius: 20,
            border: '1px solid #2a2a3e',
          }}>
            {botConfig?.testnet ? 'TESTNET' : 'PRODUÇÃO'}
          </div>
        </div>

        <button
          onClick={handleToggle}
          disabled={loading}
          style={{
            width: '100%',
            padding: '12px 0',
            borderRadius: 10,
            border: 'none',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontWeight: 700,
            fontSize: 15,
            transition: 'all 0.2s',
            background: status?.running
              ? 'linear-gradient(135deg, #ff525244, #ff525266)'
              : 'linear-gradient(135deg, #00d97e44, #00d97e66)',
            color: status?.running ? '#ff5252' : '#00d97e',
            border: `1px solid ${status?.running ? '#ff525266' : '#00d97e66'}`,
            opacity: loading ? 0.6 : 1,
          }}
        >
          {loading ? '...' : status?.running ? '⏹ Parar Bot' : '▶ Iniciar Bot'}
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <StatCard
          label="P&L Diário"
          value={dailyPnl.toFixed(2)}
          color={dailyPnl >= 0 ? '#00d97e' : '#ff5252'}
          prefix="$"
        />
        <StatCard
          label="P&L Total"
          value={totalPnl.toFixed(2)}
          color={totalPnl >= 0 ? '#00d97e' : '#ff5252'}
          prefix="$"
        />
        <StatCard
          label="P&L Não Realizado"
          value={unrealized !== null && unrealized !== undefined ? unrealized.toFixed(2) : null}
          color={unrealized >= 0 ? '#00d97e' : unrealized < 0 ? '#ff5252' : '#94a3b8'}
          prefix={unrealized !== null ? '$' : ''}
        />
        <StatCard
          label="Posição Atual"
          value={position ? `${position.side}` : 'Nenhuma'}
          color={position ? (position.side === 'BUY' ? '#00d97e' : '#ff5252') : '#94a3b8'}
        />
      </div>

      {/* Position Details */}
      {position && (
        <div style={{
          background: '#1a1a26',
          border: `1px solid ${position.side === 'BUY' ? '#00d97e33' : '#ff525233'}`,
          borderRadius: 12,
          padding: 16,
        }}>
          <p style={{ color: '#94a3b8', fontSize: 11, marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Posição Aberta</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontFamily: 'JetBrains Mono, monospace', fontSize: 13 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#94a3b8' }}>Entrada:</span>
              <span style={{ color: '#e2e8f0' }}>${position.entryPrice?.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#94a3b8' }}>Quantidade:</span>
              <span style={{ color: '#e2e8f0' }}>{position.quantity?.toFixed(5)} BTC</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#94a3b8' }}>Stop Loss:</span>
              <span style={{ color: '#ff5252' }}>${position.stopLoss?.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#94a3b8' }}>Take Profit:</span>
              <span style={{ color: '#00d97e' }}>${position.takeProfit?.toFixed(2)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Config Info */}
      {botConfig && (
        <div style={{
          background: '#12121a',
          borderRadius: 10,
          padding: 14,
          fontSize: 12,
          color: '#94a3b8',
          fontFamily: 'JetBrains Mono, monospace',
        }}>
          <p>Par: <span style={{ color: '#4c9de8' }}>{botConfig.tradingPair}</span></p>
          <p>Risco/trade: <span style={{ color: '#ffc107' }}>{(botConfig.maxRiskPerTrade * 100).toFixed(0)}%</span></p>
          <p>Perda diária máx: <span style={{ color: '#ff5252' }}>{(botConfig.maxDailyLoss * 100).toFixed(0)}%</span></p>
        </div>
      )}
    </div>
  );
}

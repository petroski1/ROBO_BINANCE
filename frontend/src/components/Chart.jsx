'use client';

import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  return (
    <div style={{
      background: '#1a1a26',
      border: '1px solid #2a2a3e',
      borderRadius: 8,
      padding: '10px 14px',
      fontSize: 12,
      fontFamily: 'JetBrains Mono, monospace',
    }}>
      <p style={{ color: '#94a3b8', marginBottom: 6 }}>{label}</p>
      {d?.close && <p style={{ color: '#e2e8f0' }}>Close: <span style={{ color: '#4c9de8' }}>${d.close.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span></p>}
      {d?.open && <p style={{ color: '#e2e8f0' }}>Open: ${d.open.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>}
      {d?.high && <p style={{ color: '#00d97e' }}>High: ${d.high.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>}
      {d?.low && <p style={{ color: '#ff5252' }}>Low: ${d.low.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>}
      {d?.volume !== undefined && <p style={{ color: '#94a3b8' }}>Vol: {d.volume.toFixed(2)}</p>}
    </div>
  );
};

export default function Chart({ candles = [], position = null, signals = [] }) {
  const data = candles.slice(-60).map((c) => ({
    time: new Date(c.openTime).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    open: c.open,
    high: c.high,
    low: c.low,
    close: c.close,
    volume: c.volume,
    isGreen: c.close >= c.open,
  }));

  const prices = data.map((d) => d.close).filter(Boolean);
  const minPrice = prices.length ? Math.min(...prices) * 0.999 : 0;
  const maxPrice = prices.length ? Math.max(...prices) * 1.001 : 100;

  return (
    <div style={{ width: '100%', height: '100%' }}>
      <ResponsiveContainer width="100%" height="75%">
        <ComposedChart data={data} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3e" vertical={false} />
          <XAxis
            dataKey="time"
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: '#2a2a3e' }}
            interval="preserveStartEnd"
          />
          <YAxis
            domain={[minPrice, maxPrice]}
            tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'JetBrains Mono' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 0 })}`}
            width={80}
          />
          <Tooltip content={<CustomTooltip />} />
          {position && (
            <ReferenceLine
              y={position.entryPrice}
              stroke="#ffc107"
              strokeDasharray="4 4"
              label={{ value: `Entry $${position.entryPrice.toFixed(0)}`, fill: '#ffc107', fontSize: 11 }}
            />
          )}
          {position?.stopLoss && (
            <ReferenceLine y={position.stopLoss} stroke="#ff5252" strokeDasharray="4 4" />
          )}
          {position?.takeProfit && (
            <ReferenceLine y={position.takeProfit} stroke="#00d97e" strokeDasharray="4 4" />
          )}
          <Line
            type="monotone"
            dataKey="close"
            stroke="#4c9de8"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: '#4c9de8' }}
          />
        </ComposedChart>
      </ResponsiveContainer>

      <ResponsiveContainer width="100%" height="25%">
        <ComposedChart data={data} margin={{ top: 0, right: 10, left: 10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#2a2a3e" vertical={false} />
          <XAxis dataKey="time" hide />
          <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} tickLine={false} axisLine={false} width={80} />
          <Bar
            dataKey="volume"
            fill="#4c9de8"
            opacity={0.5}
            radius={[2, 2, 0, 0]}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

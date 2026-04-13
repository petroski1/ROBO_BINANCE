'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import Chart from '../components/Chart';
import BotControlPanel from '../components/BotControlPanel';
import TradingHistory from '../components/TradingHistory';
import IndicatorsPanel from '../components/IndicatorsPanel';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3001';

export default function Dashboard() {
  const socketRef = useRef(null);
  const candleBufferRef = useRef([]);

  const [connected, setConnected] = useState(false);
  const [botStatus, setBotStatus] = useState({ running: false });
  const [currentPrice, setCurrentPrice] = useState(null);
  const [candles, setCandles] = useState([]);
  const [currentCandle, setCurrentCandle] = useState(null);
  const [trades, setTrades] = useState([]);
  const [signals, setSignals] = useState([]);
  const [latestSignal, setLatestSignal] = useState(null);
  const [indicators, setIndicators] = useState(null);
  const [botConfig, setBotConfig] = useState(null);
  const [balance, setBalance] = useState(null);
  const [priceChange, setPriceChange] = useState(null);

  const fetchInitialData = useCallback(async () => {
    try {
      const [statusRes, configRes, balanceRes] = await Promise.all([
        fetch(`${API_URL}/api/status`),
        fetch(`${API_URL}/api/config`),
        fetch(`${API_URL}/api/balance`),
      ]);

      if (statusRes.ok) {
        const s = await statusRes.json();
        setBotStatus({ running: s.running, position: s.position, dailyPnl: s.dailyPnl, totalPnl: s.totalPnl, unrealizedPnl: s.unrealizedPnl });
        if (s.currentPrice) setCurrentPrice(s.currentPrice);
      }
      if (configRes.ok) {
        const c = await configRes.json();
        setBotConfig(c.config);
      }
      if (balanceRes.ok) {
        const b = await balanceRes.json();
        setBalance(b.balance);
      }
    } catch (err) {
      console.error('Fetch error:', err);
    }
  }, []);

  useEffect(() => {
    fetchInitialData();

    const socket = io(WS_URL, { transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on('price_update', (data) => {
      setCurrentPrice((prev) => {
        if (prev) setPriceChange(data.price >= prev ? 'up' : 'down');
        return data.price;
      });
      if (data.candle) {
        setCurrentCandle(data.candle);
      }
    });

    socket.on('bot_status', (data) => {
      setBotStatus((prev) => ({ ...prev, running: data.running }));
    });

    socket.on('trade_executed', (data) => {
      setTrades((prev) => [data, ...prev].slice(0, 50));
      fetchInitialData();
    });

    socket.on('signal', (data) => {
      setLatestSignal(data);
      setIndicators(data.indicators);
      setSignals((prev) => [{ ...data, id: Date.now(), created_at: new Date().toISOString() }, ...prev].slice(0, 20));
    });

    socket.on('trades_history', (data) => {
      if (Array.isArray(data)) setTrades(data);
    });

    socket.on('signals_history', (data) => {
      if (Array.isArray(data)) setSignals(data);
    });

    socket.on('error', (err) => {
      console.error('Socket error:', err);
    });

    return () => socket.disconnect();
  }, [fetchInitialData]);

  // Fetch candles on load
  useEffect(() => {
    fetch(`${API_URL}/api/price`)
      .then((r) => r.json())
      .then((d) => { if (d.price) setCurrentPrice(d.price); })
      .catch(() => {});
  }, []);

  const handleStart = async () => {
    const res = await fetch(`${API_URL}/api/bot/start`, { method: 'POST' });
    if (res.ok) setBotStatus((p) => ({ ...p, running: true }));
  };

  const handleStop = async () => {
    const res = await fetch(`${API_URL}/api/bot/stop`, { method: 'POST' });
    if (res.ok) setBotStatus((p) => ({ ...p, running: false }));
  };

  const priceTrend = priceChange === 'up' ? '#00d97e' : priceChange === 'down' ? '#ff5252' : '#e2e8f0';

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0f', color: '#e2e8f0' }}>
      {/* Header */}
      <header style={{
        background: '#12121a',
        borderBottom: '1px solid #2a2a3e',
        padding: '14px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 50,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ fontSize: 20 }}>🤖</div>
          <div>
            <h1 style={{ fontSize: 16, fontWeight: 700, lineHeight: 1 }}>ROBO BINANCE</h1>
            <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>Trading Bot BTC/USDT • Claude AI</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          {currentPrice && (
            <div style={{ textAlign: 'right' }}>
              <p style={{ fontSize: 22, fontWeight: 800, fontFamily: 'JetBrains Mono', color: priceTrend, transition: 'color 0.3s' }}>
                ${currentPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </p>
              <p style={{ fontSize: 11, color: '#94a3b8' }}>BTC/USDT</p>
            </div>
          )}

          {balance && (
            <div style={{ textAlign: 'right' }}>
              <p style={{ fontSize: 14, fontFamily: 'JetBrains Mono', color: '#4c9de8' }}>
                ${balance.total?.toFixed(2)}
              </p>
              <p style={{ fontSize: 11, color: '#94a3b8' }}>Saldo Total</p>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: connected ? '#00d97e' : '#ff5252',
              boxShadow: connected ? '0 0 6px #00d97e' : 'none',
            }} />
            <span style={{ fontSize: 12, color: '#94a3b8' }}>{connected ? 'Online' : 'Offline'}</span>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 320px',
        gridTemplateRows: 'auto 1fr',
        gap: 16,
        padding: 16,
        maxWidth: 1600,
        margin: '0 auto',
      }}>
        {/* Chart - spans full left column */}
        <div style={{
          background: '#1a1a26',
          border: '1px solid #2a2a3e',
          borderRadius: 12,
          padding: 20,
          gridRow: '1 / 3',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8' }}>BTC/USDT • 5m</h2>
            <div style={{ display: 'flex', gap: 12, fontSize: 12, color: '#94a3b8', fontFamily: 'JetBrains Mono' }}>
              {botStatus.position && (
                <span style={{
                  background: botStatus.position.side === 'BUY' ? '#00d97e22' : '#ff525222',
                  color: botStatus.position.side === 'BUY' ? '#00d97e' : '#ff5252',
                  padding: '2px 10px',
                  borderRadius: 20,
                  fontSize: 11,
                  fontWeight: 700,
                }}>
                  {botStatus.position.side} @ ${botStatus.position.entryPrice?.toFixed(0)}
                </span>
              )}
            </div>
          </div>
          <div style={{ height: 420 }}>
            <Chart candles={candles} position={botStatus.position} signals={signals} />
          </div>

          {/* Indicators Row */}
          {indicators && (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(5, 1fr)',
              gap: 12,
              marginTop: 16,
              paddingTop: 16,
              borderTop: '1px solid #2a2a3e',
            }}>
              {[
                { label: 'RSI', value: indicators.rsi?.toFixed(1), color: indicators.rsi < 30 ? '#00d97e' : indicators.rsi > 70 ? '#ff5252' : '#ffc107' },
                { label: 'MACD', value: indicators.macd?.MACD?.toFixed(2), color: indicators.macd?.histogram > 0 ? '#00d97e' : '#ff5252' },
                { label: 'BB Upper', value: indicators.bb?.upper?.toFixed(0), color: '#ff5252' },
                { label: 'BB Lower', value: indicators.bb?.lower?.toFixed(0), color: '#00d97e' },
                { label: 'Vol Ratio', value: indicators.volume?.ratio?.toFixed(2) + 'x', color: indicators.volume?.ratio > 1.5 ? '#00d97e' : '#94a3b8' },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ textAlign: 'center' }}>
                  <p style={{ color: '#94a3b8', fontSize: 10, marginBottom: 4, textTransform: 'uppercase' }}>{label}</p>
                  <p style={{ color, fontSize: 14, fontFamily: 'JetBrains Mono', fontWeight: 700 }}>{value || '—'}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Panel - Bot Control */}
        <div style={{ gridRow: 1 }}>
          <div style={{ background: '#1a1a26', border: '1px solid #2a2a3e', borderRadius: 12, padding: 20 }}>
            <h2 style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 16 }}>Controle do Bot</h2>
            <BotControlPanel
              status={botStatus}
              onStart={handleStart}
              onStop={handleStop}
              config={botConfig}
            />
          </div>
        </div>

        {/* Right Panel - Indicators + History */}
        <div style={{
          gridRow: 2,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          maxHeight: 600,
          overflowY: 'auto',
        }}>
          <div style={{ background: '#1a1a26', border: '1px solid #2a2a3e', borderRadius: 12, padding: 20 }}>
            <h2 style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 16 }}>Indicadores & IA</h2>
            <IndicatorsPanel indicators={indicators} currentSignal={latestSignal} />
          </div>

          <div style={{ background: '#1a1a26', border: '1px solid #2a2a3e', borderRadius: 12, padding: 20 }}>
            <h2 style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 16 }}>Histórico</h2>
            <TradingHistory trades={trades} signals={signals} />
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer style={{
        textAlign: 'center',
        padding: '16px',
        color: '#4a4a6a',
        fontSize: 11,
        borderTop: '1px solid #1a1a26',
      }}>
        Robo Binance • Sempre comece no Testnet. Só use dinheiro real após pelo menos 2 semanas de testes com resultados positivos.
      </footer>
    </div>
  );
}

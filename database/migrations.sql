-- Trades table
CREATE TABLE IF NOT EXISTS trades (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  symbol VARCHAR(20) NOT NULL,
  side VARCHAR(4) NOT NULL CHECK (side IN ('BUY', 'SELL')),
  quantity DECIMAL(18, 8) NOT NULL,
  price DECIMAL(18, 8) NOT NULL,
  total DECIMAL(18, 8) NOT NULL,
  binance_order_id VARCHAR(50),
  status VARCHAR(20) DEFAULT 'PENDING',
  pnl DECIMAL(18, 8),
  signal_confidence DECIMAL(5, 4),
  signal_reasoning TEXT,
  stop_loss DECIMAL(18, 8),
  take_profit DECIMAL(18, 8),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Bot state (single row)
CREATE TABLE IF NOT EXISTS bot_state (
  id INTEGER PRIMARY KEY DEFAULT 1,
  is_running BOOLEAN DEFAULT false,
  started_at TIMESTAMP WITH TIME ZONE,
  stopped_at TIMESTAMP WITH TIME ZONE,
  daily_pnl DECIMAL(18, 8) DEFAULT 0,
  total_pnl DECIMAL(18, 8) DEFAULT 0,
  initial_balance DECIMAL(18, 8),
  current_position JSONB,
  last_daily_reset DATE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

INSERT INTO bot_state (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- Candles cache
CREATE TABLE IF NOT EXISTS candles (
  id SERIAL PRIMARY KEY,
  symbol VARCHAR(20) NOT NULL,
  interval_type VARCHAR(5) NOT NULL,
  open_time BIGINT NOT NULL,
  open_price DECIMAL(18, 8) NOT NULL,
  high_price DECIMAL(18, 8) NOT NULL,
  low_price DECIMAL(18, 8) NOT NULL,
  close_price DECIMAL(18, 8) NOT NULL,
  volume DECIMAL(18, 8) NOT NULL,
  close_time BIGINT NOT NULL,
  UNIQUE(symbol, interval_type, open_time)
);

-- Signals log
CREATE TABLE IF NOT EXISTS signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  symbol VARCHAR(20) NOT NULL,
  signal VARCHAR(4) NOT NULL CHECK (signal IN ('BUY', 'SELL', 'HOLD')),
  confidence DECIMAL(5, 4) NOT NULL,
  reasoning TEXT,
  indicators JSONB,
  price DECIMAL(18, 8),
  executed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_trades_created_at ON trades(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_trades_symbol ON trades(symbol);
CREATE INDEX IF NOT EXISTS idx_candles_lookup ON candles(symbol, interval_type, open_time DESC);
CREATE INDEX IF NOT EXISTS idx_signals_created_at ON signals(created_at DESC);

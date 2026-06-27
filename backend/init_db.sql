-- Create daily_candles table and hypertable for TimescaleDB
CREATE TABLE IF NOT EXISTS daily_candles (
  symbol TEXT NOT NULL,
  trade_date DATE NOT NULL,
  open NUMERIC(12,4) NOT NULL,
  high NUMERIC(12,4) NOT NULL,
  low NUMERIC(12,4) NOT NULL,
  close NUMERIC(12,4) NOT NULL,
  volume BIGINT,
  source TEXT,
  source_id TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  PRIMARY KEY (symbol, trade_date)
);

-- create hypertable if timescaledb extension is installed
SELECT create_hypertable('daily_candles', 'trade_date', if_not_exists => TRUE);

CREATE INDEX IF NOT EXISTS ix_daily_candles_symbol_date ON daily_candles(symbol, trade_date DESC);

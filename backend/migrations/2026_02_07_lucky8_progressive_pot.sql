-- Lucky 8 Progressive Pot Migration
-- Adds house purse, rollover tracking, and draw scheduling

-- Create lucky8_draws table with progressive pot support
CREATE TABLE IF NOT EXISTS lucky8_draws (
  id SERIAL PRIMARY KEY,
  draw_number INTEGER NOT NULL,
  draw_type VARCHAR(10) NOT NULL CHECK (draw_type IN ('hourly', 'daily')),
  
  -- Pot components
  house_purse DECIMAL(12,2) NOT NULL DEFAULT 0,
  ticket_sales_amount DECIMAL(12,2) DEFAULT 0,
  rollover_in DECIMAL(12,2) DEFAULT 0,
  total_pot DECIMAL(12,2) NOT NULL DEFAULT 0,
  
  -- Ticket info
  ticket_price DECIMAL(10,2) NOT NULL,
  tickets_sold INTEGER DEFAULT 0,
  
  -- Draw schedule
  scheduled_at TIMESTAMP NOT NULL,
  opens_at TIMESTAMP NOT NULL,
  closes_at TIMESTAMP,
  
  -- Results
  drawn_numbers INTEGER[],
  vrf_request_id VARCHAR(255),
  vrf_proof TEXT,
  winner_count INTEGER DEFAULT 0,
  payout_per_winner DECIMAL(12,2),
  
  -- Rollover tracking
  rollover_out DECIMAL(12,2) DEFAULT 0,
  
  -- Status: 'open', 'closed', 'drawing', 'drawn', 'paid'
  status VARCHAR(20) DEFAULT 'open',
  drawn_at TIMESTAMP,
  paid_at TIMESTAMP,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create unique constraint for draw_number + draw_type
CREATE UNIQUE INDEX IF NOT EXISTS idx_lucky8_draws_number_type 
ON lucky8_draws(draw_number, draw_type);

-- Create index for scheduled draws
CREATE INDEX IF NOT EXISTS idx_lucky8_draws_scheduled 
ON lucky8_draws(scheduled_at, status);

-- Create lucky8_tickets table
CREATE TABLE IF NOT EXISTS lucky8_tickets (
  id SERIAL PRIMARY KEY,
  draw_id INTEGER NOT NULL REFERENCES lucky8_draws(id) ON DELETE CASCADE,
  player_ref VARCHAR(255) NOT NULL,
  wallet_pubkey VARCHAR(255),
  numbers INTEGER[] NOT NULL,
  matched_numbers INTEGER[],
  is_winner BOOLEAN DEFAULT FALSE,
  payout_amount DECIMAL(12,2),
  ticket_price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_lucky8_tickets_draw 
ON lucky8_tickets(draw_id);

CREATE INDEX IF NOT EXISTS idx_lucky8_tickets_player 
ON lucky8_tickets(player_ref, created_at DESC);

-- Create rollover pools table
CREATE TABLE IF NOT EXISTS lucky8_rollover_pools (
  draw_type VARCHAR(10) PRIMARY KEY CHECK (draw_type IN ('hourly', 'daily')),
  accumulated_amount DECIMAL(12,2) DEFAULT 0,
  last_winner_draw_id INTEGER REFERENCES lucky8_draws(id),
  consecutive_no_win_draws INTEGER DEFAULT 0,
  total_historical_payouts DECIMAL(12,2) DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed initial rollover pools
INSERT INTO lucky8_rollover_pools (draw_type, accumulated_amount) 
VALUES ('hourly', 0), ('daily', 0)
ON CONFLICT (draw_type) DO NOTHING;

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for lucky8_draws
DROP TRIGGER IF EXISTS update_lucky8_draws_updated_at ON lucky8_draws;
CREATE TRIGGER update_lucky8_draws_updated_at
  BEFORE UPDATE ON lucky8_draws
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create trigger for lucky8_rollover_pools
DROP TRIGGER IF EXISTS update_lucky8_pools_updated_at ON lucky8_rollover_pools;
CREATE TRIGGER update_lucky8_pools_updated_at
  BEFORE UPDATE ON lucky8_rollover_pools
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create view for current draw stats
CREATE OR REPLACE VIEW lucky8_current_stats AS
SELECT 
  d.draw_type,
  d.id as draw_id,
  d.draw_number,
  d.total_pot,
  d.house_purse,
  d.ticket_sales_amount,
  d.rollover_in,
  d.tickets_sold,
  d.scheduled_at,
  d.status,
  p.accumulated_amount as next_rollover_amount,
  p.consecutive_no_win_draws,
  EXTRACT(EPOCH FROM (d.scheduled_at - CURRENT_TIMESTAMP)) as seconds_until_draw
FROM lucky8_draws d
LEFT JOIN lucky8_rollover_pools p ON d.draw_type = p.draw_type
WHERE d.status IN ('open', 'closed')
  AND d.scheduled_at > CURRENT_TIMESTAMP - INTERVAL '1 hour'
ORDER BY d.scheduled_at DESC;

-- Insert initial draws
-- Hourly draw (next hour)
INSERT INTO lucky8_draws (
  draw_number, draw_type, house_purse, ticket_price, 
  scheduled_at, opens_at, total_pot, status
)
SELECT 
  COALESCE(MAX(draw_number), 0) + 1,
  'hourly',
  10000,
  1,
  DATE_TRUNC('hour', CURRENT_TIMESTAMP) + INTERVAL '1 hour',
  DATE_TRUNC('hour', CURRENT_TIMESTAMP) + INTERVAL '1 hour' - INTERVAL '55 minutes',
  10000,
  'open'
FROM lucky8_draws WHERE draw_type = 'hourly'
ON CONFLICT DO NOTHING;

-- Daily draw (next midnight UTC)
INSERT INTO lucky8_draws (
  draw_number, draw_type, house_purse, ticket_price,
  scheduled_at, opens_at, total_pot, status
)
SELECT 
  COALESCE(MAX(draw_number), 0) + 1,
  'daily',
  100000,
  10,
  DATE_TRUNC('day', CURRENT_TIMESTAMP) + INTERVAL '1 day',
  DATE_TRUNC('day', CURRENT_TIMESTAMP) + INTERVAL '1 day' - INTERVAL '23 hours',
  100000,
  'open'
FROM lucky8_draws WHERE draw_type = 'daily'
ON CONFLICT DO NOTHING;

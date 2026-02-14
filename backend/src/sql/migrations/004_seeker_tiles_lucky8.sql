-- Seeker Tiles tables
CREATE TABLE IF NOT EXISTS seeker_matches (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'WAITING',
  grid_json TEXT NOT NULL,
  turn_number INTEGER NOT NULL DEFAULT 0,
  max_turns INTEGER NOT NULL DEFAULT 20,
  ante_points INTEGER NOT NULL DEFAULT 10,
  created_at_ms INTEGER NOT NULL,
  started_at_ms INTEGER,
  ended_at_ms INTEGER,
  winner_id TEXT
);
CREATE TABLE IF NOT EXISTS seeker_players (
  match_id TEXT NOT NULL,
  player_ref TEXT NOT NULL,
  points INTEGER NOT NULL DEFAULT 100,
  status TEXT NOT NULL DEFAULT 'ALIVE',
  color INTEGER NOT NULL,
  joined_at_ms INTEGER NOT NULL,
  PRIMARY KEY(match_id, player_ref)
);
CREATE TABLE IF NOT EXISTS seeker_moves (
  id TEXT PRIMARY KEY,
  match_id TEXT NOT NULL,
  player_ref TEXT NOT NULL,
  turn_number INTEGER NOT NULL,
  tile_index INTEGER NOT NULL,
  tile_type TEXT NOT NULL,
  points_change INTEGER NOT NULL DEFAULT 0,
  steal_target TEXT,
  created_at_ms INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_seeker_moves_match ON seeker_moves(match_id);

-- BuidL Lucky 8 tables
CREATE TABLE IF NOT EXISTS lucky8_draws (
  id TEXT PRIMARY KEY,
  draw_time_ms INTEGER NOT NULL,
  numbers_json TEXT,
  bonus_number INTEGER,
  status TEXT NOT NULL DEFAULT 'OPEN',
  prize_pool INTEGER NOT NULL DEFAULT 0,
  created_at_ms INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS lucky8_tickets (
  id TEXT PRIMARY KEY,
  draw_id TEXT NOT NULL,
  player_ref TEXT NOT NULL,
  numbers_json TEXT NOT NULL,
  points_paid INTEGER NOT NULL,
  matches INTEGER,
  has_bonus INTEGER DEFAULT 0,
  prize_won INTEGER DEFAULT 0,
  created_at_ms INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_lucky8_tickets_draw ON lucky8_tickets(draw_id);
CREATE INDEX IF NOT EXISTS idx_lucky8_tickets_player ON lucky8_tickets(player_ref);

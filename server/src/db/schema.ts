export const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  golden_ticket_mode TEXT NOT NULL DEFAULT 'OFF' CHECK (golden_ticket_mode IN ('OFF', 'ARMED', 'FIRED')),
  golden_ticket_probability REAL NOT NULL DEFAULT 0.01,
  force_next_golden INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS golden_ticket_award (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  awarded INTEGER NOT NULL DEFAULT 0,
  session_id TEXT,
  awarded_at TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  is_golden_ticket INTEGER NOT NULL DEFAULT 0,
  background_id TEXT,
  final_background_id TEXT,
  photo_filename TEXT NOT NULL,
  message TEXT
);

CREATE INDEX IF NOT EXISTS idx_sessions_created ON sessions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_code ON sessions(code);
`;

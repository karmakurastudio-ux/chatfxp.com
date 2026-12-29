-- Migration 0007: Persistent Companion State (10 canonical companion IDs, XP, levels, quiet mode)
-- Additive-only migration; preserves all existing tables and user profile schemas.

CREATE TABLE IF NOT EXISTS user_companions (
  user_id TEXT PRIMARY KEY,
  companion_id TEXT NOT NULL DEFAULT 'dog' CHECK (
    companion_id IN (
      'dog', 'cat', 'bird', 'capybara', 'fox', 'red_panda',
      'pigeon', 'owl', 'bat', 'hamster'
    )
  ),
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
  combo INTEGER NOT NULL DEFAULT 0 CHECK (combo >= 0 AND combo <= 10),
  last_catch_at_ms INTEGER NOT NULL DEFAULT 0,
  quiet_mode INTEGER NOT NULL DEFAULT 0 CHECK (quiet_mode IN (0, 1)),
  pet_count INTEGER NOT NULL DEFAULT 0 CHECK (pet_count >= 0),
  ball_count INTEGER NOT NULL DEFAULT 0 CHECK (ball_count >= 0),
  mango_count INTEGER NOT NULL DEFAULT 0 CHECK (mango_count >= 0),
  last_action TEXT NOT NULL DEFAULT '',
  last_interaction_at TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_user_companions_companion_id ON user_companions(companion_id);
CREATE INDEX IF NOT EXISTS idx_user_companions_updated_at ON user_companions(updated_at DESC);

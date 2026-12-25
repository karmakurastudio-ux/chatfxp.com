-- Migration 0006: Extended User Profile Fields (onboarding_completed, preferred_topics_json)
-- + D1-backed Growth Events, Invites Attribution & Weekly Digest Unsubscribe Metadata

ALTER TABLE users ADD COLUMN onboarding_completed INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN preferred_topics_json TEXT NOT NULL DEFAULT '[]';

CREATE TABLE IF NOT EXISTS growth_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type TEXT NOT NULL,
  session_key TEXT NOT NULL,
  landing_path TEXT NOT NULL,
  source_bucket TEXT NOT NULL,
  device_class TEXT NOT NULL,
  invite_code TEXT NOT NULL DEFAULT '',
  day_key TEXT NOT NULL,
  at_iso TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_growth_events_type_day ON growth_events(event_type, day_key);
CREATE INDEX IF NOT EXISTS idx_growth_events_day_desc ON growth_events(day_key DESC);
CREATE INDEX IF NOT EXISTS idx_growth_events_landing ON growth_events(landing_path);

CREATE TABLE IF NOT EXISTS growth_invites (
  code TEXT PRIMARY KEY,
  target_path TEXT NOT NULL,
  created_at_iso TEXT NOT NULL,
  opens_count INTEGER NOT NULL DEFAULT 0,
  signups_count INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_growth_invites_created ON growth_invites(created_at_iso DESC);

CREATE TABLE IF NOT EXISTS growth_meta (
  key TEXT PRIMARY KEY,
  int_value INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO growth_meta (key, int_value) VALUES ('digest_unsubscribed_count', 0);

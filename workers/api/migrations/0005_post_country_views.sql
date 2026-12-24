-- Migration 0005: Per-post country view breakdown stats (indexed for fast single & batch lookups)
CREATE TABLE IF NOT EXISTS post_country_views (
  post_id TEXT NOT NULL,
  country_code TEXT NOT NULL,
  view_count INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (post_id, country_code)
);

CREATE INDEX IF NOT EXISTS idx_post_country_views_post_count
  ON post_country_views(post_id, view_count DESC);

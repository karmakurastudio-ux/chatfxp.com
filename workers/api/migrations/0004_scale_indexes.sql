-- Migration 0004: Composite scale indexes for high-traffic chat rooms, DMs, and active user lookups (zero full-table scans)

CREATE INDEX IF NOT EXISTS idx_messages_room_vertical_created
  ON messages(room_type, vertical, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_messages_sender_created
  ON messages(sender_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_users_id_active
  ON users(id, is_active);

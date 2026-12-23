-- Migration 0003: Extended User Profile Fields for Google OAuth + Email/OTP Onboarding
-- Supports full_name, dob, username, alt_nickname, use_alt_nickname_default, auth_provider, updated_at, is_active.

ALTER TABLE users ADD COLUMN full_name TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN username TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN dob TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN alt_nickname TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN use_alt_nickname_default INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN auth_provider TEXT NOT NULL DEFAULT 'email_otp' CHECK (auth_provider IN ('google', 'email_otp'));
ALTER TABLE users ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;

UPDATE users SET updated_at = datetime('now') WHERE updated_at = '';

CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);

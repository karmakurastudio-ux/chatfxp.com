-- chatfxp.com D1 Schema (Cloudflare Free-Tier Optimized: Explicit Indexes on Every Query/Sort/Join Column)
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  display_name TEXT NOT NULL,
  username TEXT NOT NULL DEFAULT '',
  dob TEXT NOT NULL DEFAULT '',
  alt_nickname TEXT NOT NULL DEFAULT '',
  use_alt_nickname_default INTEGER NOT NULL DEFAULT 0,
  auth_provider TEXT NOT NULL DEFAULT 'email_otp' CHECK (auth_provider IN ('google', 'email_otp')),
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'editor', 'admin')),
  city TEXT NOT NULL DEFAULT 'תל אביב-יפו',
  country TEXT NOT NULL DEFAULT 'IL',
  avatar_url TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  interests_json TEXT NOT NULL DEFAULT '[]',
  password_hash TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_city ON users(city);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);
CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at DESC);

CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vertical TEXT NOT NULL DEFAULT 'forum',
  category TEXT NOT NULL DEFAULT 'כללי',
  city TEXT NOT NULL DEFAULT 'תל אביב-יפו',
  country TEXT NOT NULL DEFAULT 'IL',
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  media_url TEXT NOT NULL DEFAULT '',
  post_type TEXT NOT NULL DEFAULT 'text' CHECK (post_type IN ('text', 'image', 'poll', 'music', 'literature', 'video')),
  poll_options_json TEXT NOT NULL DEFAULT '[]',
  reactions_count INTEGER NOT NULL DEFAULT 0,
  comments_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_posts_vertical_created ON posts(vertical, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_city_created ON posts(city, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_author_created ON posts(author_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_category_created ON posts(category, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);

CREATE TABLE IF NOT EXISTS reactions (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reaction_type TEXT NOT NULL DEFAULT 'like' CHECK (reaction_type IN ('like', 'love', 'haha', 'wow', 'applause')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(post_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_reactions_post_id ON reactions(post_id);
CREATE INDEX IF NOT EXISTS idx_reactions_user_id ON reactions(user_id);

CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  parent_id TEXT REFERENCES comments(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  is_anonymous INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_comments_post_created ON comments(post_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_comments_parent_id ON comments(parent_id);
CREATE INDEX IF NOT EXISTS idx_comments_author_id ON comments(author_id);

CREATE TABLE IF NOT EXISTS friendships (
  id TEXT PRIMARY KEY,
  requester_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  addressee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'not_friends' CHECK (status IN ('not_friends', 'request_sent', 'request_received', 'friends', 'blocked')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(requester_id, addressee_id)
);

CREATE INDEX IF NOT EXISTS idx_friendships_requester_status ON friendships(requester_id, status);
CREATE INDEX IF NOT EXISTS idx_friendships_addressee_status ON friendships(addressee_id, status);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL,
  room_type TEXT NOT NULL DEFAULT 'dm' CHECK (room_type IN ('dm', 'vertical')),
  sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recipient_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  vertical TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  media_url TEXT NOT NULL DEFAULT '',
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_messages_thread_created ON messages(thread_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_messages_vertical_created ON messages(vertical, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_recipient_unread ON messages(recipient_id, is_read);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);

CREATE TABLE IF NOT EXISTS calendar_events (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT 'תל אביב-יפו',
  country TEXT NOT NULL DEFAULT 'IL',
  event_date TEXT NOT NULL,
  hebrew_date TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'community',
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_calendar_events_date ON calendar_events(event_date ASC);
CREATE INDEX IF NOT EXISTS idx_calendar_events_city ON calendar_events(city);
CREATE INDEX IF NOT EXISTS idx_calendar_events_category ON calendar_events(category);

CREATE TABLE IF NOT EXISTS content_tasks (
  id TEXT PRIMARY KEY,
  campaign_title TEXT NOT NULL,
  title TEXT NOT NULL,
  vertical TEXT NOT NULL DEFAULT 'forum',
  format TEXT NOT NULL DEFAULT 'post' CHECK (format IN ('post', 'reel', 'poll', 'article', 'tags')),
  due_date TEXT NOT NULL,
  brief TEXT NOT NULL DEFAULT '',
  assignee_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'review', 'done')),
  draft_content TEXT NOT NULL DEFAULT '',
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_content_tasks_status_due ON content_tasks(status, due_date ASC);
CREATE INDEX IF NOT EXISTS idx_content_tasks_assignee ON content_tasks(assignee_id);
CREATE INDEX IF NOT EXISTS idx_content_tasks_vertical ON content_tasks(vertical);
CREATE INDEX IF NOT EXISTS idx_content_tasks_created ON content_tasks(created_at DESC);

CREATE TABLE IF NOT EXISTS ai_usage_daily (
  usage_date TEXT NOT NULL,
  user_id TEXT NOT NULL,
  requests_count INTEGER NOT NULL DEFAULT 0,
  est_neurons INTEGER NOT NULL DEFAULT 0,
  heavy_calls_count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (usage_date, user_id)
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_daily_date ON ai_usage_daily(usage_date);

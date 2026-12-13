-- StrictMommy D1 schema. Apply with: npm run db:migrate

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,                 -- also the RevenueCat app user id
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER,
  apple_sub TEXT UNIQUE,               -- Sign in with Apple stable user id
  apple_refresh_token TEXT,            -- AES-GCM encrypted; used to revoke on delete
  email TEXT                           -- only if shared via Apple (often a relay address)
);

CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  secret_hash TEXT NOT NULL,           -- SHA-256 of the device secret
  platform TEXT,
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER
);
CREATE INDEX IF NOT EXISTS devices_user ON devices(user_id);

CREATE TABLE IF NOT EXISTS backups (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data TEXT NOT NULL,                  -- AES-GCM encrypted JSON document
  client_updated_at INTEGER NOT NULL,
  server_updated_at INTEGER NOT NULL,
  size INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS entitlements (
  app_user_id TEXT PRIMARY KEY,
  active INTEGER NOT NULL,
  expires_at INTEGER,                  -- ms epoch; NULL = lifetime / unknown
  product_id TEXT,
  period_type TEXT,
  store TEXT,
  environment TEXT,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS webhook_events (
  id TEXT PRIMARY KEY,
  type TEXT,
  app_user_id TEXT,
  received_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_usage (
  user_id TEXT NOT NULL,
  day TEXT NOT NULL,                   -- YYYY-MM-DD (UTC)
  feature TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day, feature)
);

-- Metadata only (no questions, answers or photos). Pruned after 30 days.
CREATE TABLE IF NOT EXISTS ai_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT,
  feature TEXT,
  at INTEGER NOT NULL,
  model TEXT,
  status TEXT,
  input_tokens INTEGER,
  output_tokens INTEGER,
  cache_read_tokens INTEGER
);
CREATE INDEX IF NOT EXISTS ai_log_at ON ai_log(at);

-- "Report this answer" (App Store: users can flag AI output).
CREATE TABLE IF NOT EXISTS ai_feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT,
  feature TEXT,
  reason TEXT,
  excerpt TEXT,                        -- up to 1,000 characters the user chose to send
  at INTEGER NOT NULL
);

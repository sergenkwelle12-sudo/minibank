-- MiniBank database schema (PostgreSQL). Safe to run many times.

CREATE TABLE IF NOT EXISTS users (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT NOT NULL UNIQUE,
  password   TEXT NOT NULL,                   -- bcrypt hash
  role       TEXT NOT NULL DEFAULT 'customer', -- customer, admin
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS accounts (
  id             SERIAL PRIMARY KEY,
  user_id        INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  account_number TEXT NOT NULL UNIQUE,
  balance        NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (balance >= 0),
  status         TEXT NOT NULL DEFAULT 'active', -- active, blocked
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transactions (
  id           SERIAL PRIMARY KEY,
  from_account INTEGER REFERENCES accounts(id) ON DELETE SET NULL,
  to_account   INTEGER REFERENCES accounts(id) ON DELETE SET NULL,
  amount       NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  type         TEXT NOT NULL, -- deposit, withdraw, transfer, loan
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS transactions_from_idx ON transactions (from_account, created_at);
CREATE INDEX IF NOT EXISTS transactions_to_idx ON transactions (to_account, created_at);

CREATE TABLE IF NOT EXISTS loans (
  id         SERIAL PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount     NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  reason     TEXT NOT NULL,
  status     TEXT NOT NULL DEFAULT 'pending', -- pending, approved, rejected
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Simple rate limiting for login and sign-up.
CREATE TABLE IF NOT EXISTS rate_limits (
  key        TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS rate_limits_key_idx ON rate_limits (key, created_at);

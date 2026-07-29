-- Idempotent on purpose: the keeper runs this on every startup instead of
-- relying on a separate migration-tracking tool.

DO $$ BEGIN
  CREATE TYPE request_status AS ENUM ('pending', 'revealed', 'callback_failed', 'refunded', 'error');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS dealer_state (
  dealer_address        TEXT PRIMARY KEY,
  card_entropy_address  TEXT NOT NULL,
  chain_length          INTEGER NOT NULL DEFAULT 0,
  last_scanned_block    BIGINT NOT NULL DEFAULT 0,
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS requests (
  sequence_number   BIGINT PRIMARY KEY,
  provider          TEXT NOT NULL,
  requester         TEXT NOT NULL,
  num_cards         SMALLINT NOT NULL,
  user_random       TEXT NOT NULL,
  gas_limit         BIGINT NOT NULL,
  request_block     BIGINT NOT NULL,
  request_tx_hash   TEXT NOT NULL,
  status            request_status NOT NULL DEFAULT 'pending',
  reveal_tx_hash    TEXT,
  revealed_at       TIMESTAMPTZ,
  error_message     TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_requests_provider_status
  ON requests (provider, status, sequence_number);

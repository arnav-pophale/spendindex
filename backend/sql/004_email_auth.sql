-- Existing local accounts retain all data but must verify their email before login.
BEGIN;
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS auth_version BIGINT NOT NULL DEFAULT 0;
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS email_token_hash VARCHAR(64);
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS email_token_purpose VARCHAR(10);
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS email_token_expires TIMESTAMPTZ;
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS email_token_sent TIMESTAMPTZ;
CREATE UNIQUE INDEX IF NOT EXISTS app_users_email_token_hash_idx ON app_users(email_token_hash);
COMMIT;

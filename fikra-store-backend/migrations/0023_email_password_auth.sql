-- Unpublished phone-only accounts used synthetic emails and cannot sign in.
DELETE FROM users
 WHERE role = 'customer'
   AND email LIKE '%@customer.fikra.local';

DELETE FROM users
 WHERE role = 'marketer'
   AND email LIKE '%@marketer.fikra.local';

DROP TABLE IF EXISTS otp_challenges;

CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user
    ON password_reset_tokens (user_id);

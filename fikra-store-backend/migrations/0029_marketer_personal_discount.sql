-- Personal marketer shopping discount, referral-code window, and order snapshot.
ALTER TABLE marketers
    ADD COLUMN IF NOT EXISTS personal_discount_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS personal_discount_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS code_active BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS code_starts_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS code_ends_at TIMESTAMPTZ;

ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS personal_discount_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS personal_discount_usd DOUBLE PRECISION NOT NULL DEFAULT 0;

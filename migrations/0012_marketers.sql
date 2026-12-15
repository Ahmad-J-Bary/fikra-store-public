-- Marketers: a marketer account is a users row with role 'marketer'.
CREATE TABLE IF NOT EXISTS marketers (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    code TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending',
    customer_discount_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
    commission_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
    instagram TEXT NOT NULL DEFAULT '',
    whatsapp TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_marketers_code
    ON marketers (upper(code)) WHERE code <> '';

CREATE TABLE IF NOT EXISTS marketer_defaults (
    id BOOLEAN PRIMARY KEY DEFAULT TRUE,
    customer_discount_pct DOUBLE PRECISION NOT NULL DEFAULT 5,
    commission_pct DOUBLE PRECISION NOT NULL DEFAULT 5
);
INSERT INTO marketer_defaults (id) VALUES (TRUE) ON CONFLICT (id) DO NOTHING;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_code TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS coupon_discount_usd DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS marketer_id UUID REFERENCES marketers(user_id) ON DELETE SET NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS commission_pct DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS commission_usd DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS commission_status TEXT NOT NULL DEFAULT 'none';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS commission_paid_at TIMESTAMPTZ;

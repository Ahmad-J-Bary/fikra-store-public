-- The admin sets the customer type by phone number, because storefront customers have no login.
CREATE TABLE IF NOT EXISTS customer_tiers (
    phone TEXT PRIMARY KEY,
    tier TEXT NOT NULL DEFAULT 'retail',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

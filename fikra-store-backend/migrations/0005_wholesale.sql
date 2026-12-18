-- Wholesale pricing per product.
-- At or below wholesale_threshold the half-wholesale price applies.
-- Above it the wholesale price applies.
ALTER TABLE products ADD COLUMN IF NOT EXISTS wholesale_price_usd DOUBLE PRECISION;
ALTER TABLE products ADD COLUMN IF NOT EXISTS half_wholesale_price_usd DOUBLE PRECISION;
ALTER TABLE products ADD COLUMN IF NOT EXISTS wholesale_threshold INTEGER NOT NULL DEFAULT 10;

-- The admin promotes a customer to half or wholesale so they can see those prices.
ALTER TABLE users ADD COLUMN IF NOT EXISTS price_tier TEXT NOT NULL DEFAULT 'retail';

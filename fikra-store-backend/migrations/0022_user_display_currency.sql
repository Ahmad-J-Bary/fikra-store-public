-- Storefront display currency chosen in the signed-in customer profile.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS display_currency TEXT NOT NULL DEFAULT 'USD';

ALTER TABLE users
  DROP CONSTRAINT IF EXISTS users_display_currency_check;

ALTER TABLE users
  ADD CONSTRAINT users_display_currency_check
  CHECK (display_currency IN ('USD', 'SYP'));

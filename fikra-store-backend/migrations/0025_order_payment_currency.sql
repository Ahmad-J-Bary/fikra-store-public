-- Checkout currency chosen in "طلبك". Existing orders stay in USD.
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS payment_currency TEXT NOT NULL DEFAULT 'USD';

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS payment_rate DOUBLE PRECISION NOT NULL DEFAULT 1;

ALTER TABLE orders
  DROP CONSTRAINT IF EXISTS orders_payment_currency_check;

ALTER TABLE orders
  ADD CONSTRAINT orders_payment_currency_check
    CHECK (payment_currency IN ('USD', 'SYP'));

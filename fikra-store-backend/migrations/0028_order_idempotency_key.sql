-- Add optional client-supplied idempotency key for order creation retries.
ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS orders_user_idempotency_key_idx
    ON orders (user_id, idempotency_key)
    WHERE idempotency_key IS NOT NULL;

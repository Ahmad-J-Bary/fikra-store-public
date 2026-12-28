-- Payment is only unpaid or paid. Old refunded-outside rows become unpaid.
UPDATE orders
SET payment_status = 'unpaid'
WHERE payment_status IS DISTINCT FROM 'paid'
  AND payment_status IS DISTINCT FROM 'unpaid';

ALTER TABLE orders
    DROP CONSTRAINT IF EXISTS orders_payment_status_check;

ALTER TABLE orders
    ADD CONSTRAINT orders_payment_status_check
    CHECK (payment_status IN ('unpaid', 'paid'));

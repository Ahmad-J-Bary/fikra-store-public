-- Atomic order number source so two checkouts never get the same number.
CREATE SEQUENCE IF NOT EXISTS order_number_seq MINVALUE 0 START 0;
SELECT setval(
    'order_number_seq',
    GREATEST(
        0,
        COALESCE(
            (SELECT MAX(SUBSTRING(order_no FROM 4)::bigint) - 102400
             FROM orders WHERE order_no ~ '^FK-[0-9]+$'),
            0
        )
    ),
    false
);

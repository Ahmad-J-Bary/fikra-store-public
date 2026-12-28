-- Delivery cities with a shipping fee stored in USD (the shop base currency).
CREATE TABLE IF NOT EXISTS delivery_cities (
    id UUID PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    shipping_usd DOUBLE PRECISION NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Shipping fee frozen on each order, and the chosen product color on each line.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipping_usd DOUBLE PRECISION NOT NULL DEFAULT 0;

ALTER TABLE order_items ADD COLUMN IF NOT EXISTS color_name TEXT NOT NULL DEFAULT '';
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS color_hex TEXT NOT NULL DEFAULT '';

-- Seed the cities the cart already offered, all visible with zero delivery fee.
INSERT INTO delivery_cities (id, name, shipping_usd, active, sort_order)
VALUES
    (gen_random_uuid(), 'دمشق', 0, TRUE, 1),
    (gen_random_uuid(), 'حلب', 0, TRUE, 2),
    (gen_random_uuid(), 'حمص', 0, TRUE, 3),
    (gen_random_uuid(), 'درعا', 0, TRUE, 4),
    (gen_random_uuid(), 'الشام', 0, TRUE, 5),
    (gen_random_uuid(), 'حماة', 0, TRUE, 6),
    (gen_random_uuid(), 'ادلب', 0, TRUE, 7),
    (gen_random_uuid(), 'طرطوس', 0, TRUE, 8),
    (gen_random_uuid(), 'اللاذقية', 0, TRUE, 9),
    (gen_random_uuid(), 'دير الزور', 0, TRUE, 10),
    (gen_random_uuid(), 'منبج', 0, TRUE, 11),
    (gen_random_uuid(), 'ريف الشام', 0, TRUE, 12),
    (gen_random_uuid(), 'الرقة', 0, TRUE, 13),
    (gen_random_uuid(), 'القامشلي', 0, TRUE, 14),
    (gen_random_uuid(), 'البوكمال', 0, TRUE, 15),
    (gen_random_uuid(), 'الحسكة', 0, TRUE, 16),
    (gen_random_uuid(), 'القنيطرة', 0, TRUE, 17),
    (gen_random_uuid(), 'تركيا', 0, TRUE, 18),
    (gen_random_uuid(), 'لبنان', 0, TRUE, 19),
    (gen_random_uuid(), 'السويداء', 0, TRUE, 20),
    (gen_random_uuid(), 'الدانا', 0, TRUE, 21)
ON CONFLICT (name) DO NOTHING;

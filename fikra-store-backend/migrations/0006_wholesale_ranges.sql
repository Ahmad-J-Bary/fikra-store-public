-- Quantity ranges per product.
-- From half_wholesale_min_qty to wholesale_min_qty - 1 the half-wholesale price applies.
-- From wholesale_min_qty and above the wholesale price applies.
ALTER TABLE products ADD COLUMN IF NOT EXISTS half_wholesale_min_qty INTEGER NOT NULL DEFAULT 1;
ALTER TABLE products ADD COLUMN IF NOT EXISTS wholesale_min_qty INTEGER NOT NULL DEFAULT 10;

-- Keep the old threshold value: the wholesale range used to start one unit above it.
UPDATE products SET wholesale_min_qty = wholesale_threshold + 1
 WHERE wholesale_min_qty = 10 AND wholesale_threshold <> 9;

-- Which tiers may see the product. Retail customers see every product.
ALTER TABLE products ADD COLUMN IF NOT EXISTS visible_to_half BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE products ADD COLUMN IF NOT EXISTS visible_to_wholesale BOOLEAN NOT NULL DEFAULT TRUE;

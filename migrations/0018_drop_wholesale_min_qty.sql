-- Remove quantity thresholds for wholesale and half-wholesale pricing.
ALTER TABLE products DROP COLUMN IF EXISTS half_wholesale_min_qty;
ALTER TABLE products DROP COLUMN IF EXISTS wholesale_min_qty;

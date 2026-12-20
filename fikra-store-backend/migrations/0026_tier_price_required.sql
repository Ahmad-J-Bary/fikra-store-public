-- A merchant tier without its own price is not offered to that tier.
UPDATE products
SET visible_to_half = FALSE
WHERE half_wholesale_price_usd IS NULL OR half_wholesale_price_usd <= 0;

UPDATE products
SET visible_to_wholesale = FALSE
WHERE wholesale_price_usd IS NULL OR wholesale_price_usd <= 0;

-- One phone-tier row per digit form, stored as digits only.
DELETE FROM customer_tiers a
USING customer_tiers b
WHERE regexp_replace(a.phone, '[^0-9]', '', 'g') = regexp_replace(b.phone, '[^0-9]', '', 'g')
  AND a.ctid <> b.ctid
  AND (
    a.updated_at < b.updated_at
    OR (a.updated_at = b.updated_at AND a.ctid < b.ctid)
  );

UPDATE customer_tiers
SET phone = regexp_replace(phone, '[^0-9]', '', 'g')
WHERE phone IS DISTINCT FROM regexp_replace(phone, '[^0-9]', '', 'g');

-- A customer who registered after the phone was approved inherits that tier.
UPDATE users u
SET price_tier = t.tier
FROM customer_tiers t
WHERE u.role = 'customer'
  AND regexp_replace(u.phone, '[^0-9]', '', 'g') = t.phone
  AND u.price_tier IS DISTINCT FROM t.tier;

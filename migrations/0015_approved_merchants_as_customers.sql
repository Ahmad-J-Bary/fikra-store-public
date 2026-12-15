-- Approved merchant applications must appear in the customers table even
-- when the customer never placed an order.
-- The storefront sign-in is local (OTP), so these rows are phone-keyed
-- records with no usable login: the email is local-only and the password
-- hash is not a real credential for any sign-in route.
-- Backfill applications approved before this rule existed, then keep the
-- customer tier in step whenever an approved application exists.
UPDATE users u
SET price_tier = ct.tier
FROM customer_tiers ct
WHERE u.role = 'customer'
  AND regexp_replace(u.phone, '[^0-9]', '', 'g') = regexp_replace(ct.phone, '[^0-9]', '', 'g');

INSERT INTO users (id, email, password_hash, full_name, phone, role, price_tier)
SELECT
    md5(a.phone)::uuid,
    a.phone || '@merchant.fikra.local',
    '!no-login',
    CASE WHEN a.full_name <> '' THEN a.full_name ELSE a.store_name END,
    a.phone,
    'customer',
    ct.tier
FROM merchant_applications a
JOIN customer_tiers ct
  ON regexp_replace(ct.phone, '[^0-9]', '', 'g') = a.phone
WHERE a.status = 'approved'
  AND ct.tier IN ('half', 'wholesale')
  AND NOT EXISTS (
    SELECT 1 FROM users u
    WHERE u.role = 'customer'
      AND regexp_replace(u.phone, '[^0-9]', '', 'g') = a.phone
  )
  AND NOT EXISTS (
    SELECT 1 FROM users u WHERE u.email = a.phone || '@merchant.fikra.local'
  )
ON CONFLICT (email) DO NOTHING;

UPDATE users u
SET price_tier = ct.tier
FROM merchant_applications a
JOIN customer_tiers ct
  ON regexp_replace(ct.phone, '[^0-9]', '', 'g') = a.phone
WHERE a.status = 'approved'
  AND ct.tier IN ('half', 'wholesale')
  AND u.role = 'customer'
  AND regexp_replace(u.phone, '[^0-9]', '', 'g') = a.phone;

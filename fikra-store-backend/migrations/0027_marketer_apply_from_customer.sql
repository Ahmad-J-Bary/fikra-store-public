-- Marketer applications now come from a signed-in customer account.
ALTER TABLE marketers ADD COLUMN IF NOT EXISTS channels TEXT NOT NULL DEFAULT '[]';
ALTER TABLE marketers ADD COLUMN IF NOT EXISTS profile_link TEXT NOT NULL DEFAULT '';
ALTER TABLE marketers ADD COLUMN IF NOT EXISTS payout_methods TEXT NOT NULL DEFAULT '[]';
ALTER TABLE marketers ADD COLUMN IF NOT EXISTS payout_fav TEXT NOT NULL DEFAULT '';

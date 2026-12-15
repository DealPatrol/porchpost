-- Per-platform pricing ($89/month per platform). Idempotent: safe to run more than once.
-- platforms: selected platform ids (facebook, instagram, google, nextdoor, tiktok, other).
-- platforms_setup: the subset where the owner has no page yet and asked us to create it.

ALTER TABLE onboarding_submissions ADD COLUMN IF NOT EXISTS platforms text[] NOT NULL DEFAULT '{}';
ALTER TABLE onboarding_submissions ADD COLUMN IF NOT EXISTS platforms_setup text[] NOT NULL DEFAULT '{}';

ALTER TABLE businesses ADD COLUMN IF NOT EXISTS platforms text[] NOT NULL DEFAULT '{}';
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS platforms_setup text[] NOT NULL DEFAULT '{}';

-- Current plan values: platforms | agency | self (pilot/standard/pro are retired).

-- SMS opt-in consent (US A2P 10DLC). Idempotent: safe to run more than once.
-- sms_consent_at is set by the server; sms_consent_text is the exact wording shown,
-- stored only when the person consented.

ALTER TABLE onboarding_submissions ADD COLUMN IF NOT EXISTS sms_consent boolean NOT NULL DEFAULT false;
ALTER TABLE onboarding_submissions ADD COLUMN IF NOT EXISTS sms_consent_at timestamptz;
ALTER TABLE onboarding_submissions ADD COLUMN IF NOT EXISTS sms_consent_text text;

ALTER TABLE businesses ADD COLUMN IF NOT EXISTS sms_consent boolean NOT NULL DEFAULT false;
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS sms_consent_at timestamptz;

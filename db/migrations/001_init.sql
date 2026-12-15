-- PorchPost initial schema. Idempotent: safe to run more than once.

CREATE TABLE IF NOT EXISTS businesses (
  id                 text PRIMARY KEY,
  name               text NOT NULL,
  trade              text NOT NULL,              -- lawn | hvac | roofing | cleaning
  town               text NOT NULL,
  state              text NOT NULL DEFAULT '',
  services           text[] NOT NULL DEFAULT '{}',
  tone               text,
  contact_phone      text,                        -- public number used in calls to action
  website            text,
  owner_phone        text NOT NULL UNIQUE,        -- E.164, the phone that texts photos and approves posts
  owner_name         text,
  email              text,
  plan               text,                        -- pilot | standard | pro | agency | self
  buffer_profile_ids text[] NOT NULL DEFAULT '{}',
  google_location_id text,
  facebook_page_id   text,
  timezone           text NOT NULL DEFAULT 'America/Chicago',
  active             boolean NOT NULL DEFAULT true,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS drafts (
  id           text PRIMARY KEY,
  status       text NOT NULL CHECK (status IN ('pending', 'approved', 'posted', 'expired')),
  source       text NOT NULL CHECK (source IN ('photo', 'review', 'calendar', 'manual')),
  content      jsonb NOT NULL,
  owner_phone  text,
  business_id  text REFERENCES businesses (id) ON DELETE SET NULL,
  photo_url    text,
  revisions    integer NOT NULL DEFAULT 0,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  scheduled_at timestamptz,
  posted_at    timestamptz,
  external_id  text,
  error        text
);

CREATE INDEX IF NOT EXISTS drafts_owner_phone_status_idx ON drafts (owner_phone, status);
CREATE INDEX IF NOT EXISTS drafts_status_idx ON drafts (status);

CREATE TABLE IF NOT EXISTS onboarding_submissions (
  id            text PRIMARY KEY,
  business_name text NOT NULL,
  owner_name    text NOT NULL,
  mobile        text NOT NULL,
  email         text,
  trade         text NOT NULL,
  town          text NOT NULL,
  state         text NOT NULL,
  services      text NOT NULL,
  google_url    text,
  facebook_url  text,
  tone          text NOT NULL,
  plan          text NOT NULL,
  paid          boolean NOT NULL DEFAULT false,
  data          jsonb NOT NULL,                   -- full validated submission
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS onboarding_submissions_created_at_idx ON onboarding_submissions (created_at);

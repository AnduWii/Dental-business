-- =====================================================================
-- Official pilot + paid plan after it (2026-12-31)
--
-- Safe to run on its own and safe to run twice. It includes everything in
-- 0003_billing.sql (never applied in production), so running this one file
-- is enough to turn billing on.
--
-- pilot_ends_at already exists (0001). An admin sets it with "Start official
-- pilot" in /admin; the app reads it to show the payment page after day 14.
-- =====================================================================
alter table clinics
  add column if not exists stripe_customer_id     text,
  add column if not exists stripe_subscription_id text,
  add column if not exists current_period_end     timestamptz,
  -- Price agreed with the clinic, in CAD cents. Null means the default $150.
  add column if not exists monthly_price_cents    integer
    check (monthly_price_cents is null or monthly_price_cents between 100 and 1000000);

create index if not exists clinics_stripe_customer_idx on clinics(stripe_customer_id);

-- New clinics get a text-back that fits any business, not only dental.
-- Existing clinics keep whatever message they have now.
alter table clinics alter column textback_message set default
  'Hi, this is {{clinic}}. Sorry we missed your call. Reply here and we''ll get you sorted. How can we help?';

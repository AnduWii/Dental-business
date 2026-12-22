-- 0005: Web Push subscriptions (phone and desktop pop-up alerts).
-- One row per browser/device a staff member turned alerts on for.
-- Written by /api/push/subscribe (service role, after checking the user's
-- clinic); read by src/lib/push.ts (service role) when a missed call or lead
-- arrives. Staff can see and remove only their own rows.

create table if not exists push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  clinic_id   uuid not null references clinics(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  user_agent  text,
  created_at  timestamptz not null default now()
);
create index if not exists push_subscriptions_clinic_idx on push_subscriptions(clinic_id);

alter table push_subscriptions enable row level security;

-- Read and delete only. Rows are added by the server, which sets clinic_id from
-- the user's profile; a client-side insert could name another clinic.
create policy "own push subscriptions read" on push_subscriptions
  for select using (user_id = auth.uid());
create policy "own push subscriptions delete" on push_subscriptions
  for delete using (user_id = auth.uid());

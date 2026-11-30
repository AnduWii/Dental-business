-- =====================================================================
-- 0005 · Appointment requests + front-desk schedule
--
-- The AI can offer open times (the clinic's weekly hours, minus times busy
-- on its connected calendar feed and times already requested) and record the patient's pick as a PENDING request.
-- Nothing is booked until staff confirm it in the dashboard, which texts
-- (and, if the patient gave one and email is configured, emails) a
-- confirmation. Off by default per clinic (clinics.booking_enabled).
-- Hand-apply in the Supabase SQL editor, then record it in CLAUDE.md.
-- =====================================================================

alter table clinics
  add column if not exists booking_enabled boolean not null default false,
  -- {"mon":["09:00","17:00"], ...}; a missing day means closed.
  add column if not exists booking_hours jsonb not null default
    '{"mon":["09:00","17:00"],"tue":["09:00","17:00"],"wed":["09:00","17:00"],"thu":["09:00","17:00"],"fri":["09:00","17:00"]}'::jsonb,
  add column if not exists slot_minutes int not null default 60
    check (slot_minutes between 15 and 240),
  -- Private iCal feed of the clinic's real calendar (Google / Outlook / iCloud /
  -- PMS export). When set, only times free on it are offered. Treat as a secret.
  add column if not exists calendar_ics_url text;

-- Front-desk schedule: who gets paged when. [{"name","days":["mon",..],"start":"08:00",
-- "end":"16:00","phone","email"}]. Empty = page the default notify_phone/notify_email.
alter table clinics
  add column if not exists notify_schedule jsonb not null default '[]'::jsonb;

-- Optional email the patient gives the assistant for confirmations.
alter table patients add column if not exists email text;

do $$ begin
  create type appointment_status as enum (
    'pending',     -- reserved, waiting for staff to approve
    'confirmed',   -- staff approved, patient notified
    'declined',    -- staff declined, patient asked to pick again
    'canceled',    -- dropped (patient moved on or took another offer)
    'waitlisted',  -- wanted a time someone else reserved first
    'offered',     -- that time freed up and this patient was told (held for them until offer_expires_at)
    'expired'      -- they didn't reply in time; it moved to the next person
  );
exception when duplicate_object then null; end $$;

create table if not exists appointments (
  id               uuid primary key default gen_random_uuid(),
  clinic_id        uuid not null references clinics(id) on delete cascade,
  patient_id       uuid not null references patients(id) on delete cascade,
  -- Cascade so the 365-day conversation purge also removes old requests.
  conversation_id  uuid references conversations(id) on delete cascade,
  requested_start  timestamptz not null,            -- what the patient picked
  start_at         timestamptz not null,            -- final time (staff may change it)
  duration_minutes int not null default 60,
  status           appointment_status not null default 'pending',
  confirmed_at     timestamptz,
  offer_expires_at timestamptz,                     -- reply-by time for an 'offered' row
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists appointments_clinic_start on appointments (clinic_id, start_at);
create index if not exists appointments_conversation on appointments (conversation_id);
create index if not exists appointments_offers_due on appointments (offer_expires_at)
  where status = 'offered';
create index if not exists appointments_waitlist on appointments (clinic_id, start_at, created_at)
  where status = 'waitlisted';

-- One live (pending or confirmed) hold per clinic per start time: first
-- request wins; later ones for the same time go on the waitlist.
create unique index if not exists appointments_one_live_hold
  on appointments (clinic_id, start_at)
  where status in ('pending', 'confirmed');

drop trigger if exists appointments_updated_at on appointments;
create trigger appointments_updated_at
  before update on appointments
  for each row execute function set_updated_at();

alter table appointments enable row level security;

drop policy if exists "clinic appointments" on appointments;
create policy "clinic appointments" on appointments
  for select using (clinic_id in (select user_clinic_ids()));

alter publication supabase_realtime add table appointments;

-- 0006: the day and time a caller would prefer for an appointment.
-- A preference captured by the text intake (e.g. "Tue or Wed morning"),
-- never a booking: staff offer and confirm the real time. Shown on the
-- conversation banner and in the front-desk page. Safe to run twice.
alter table public.conversations
  add column if not exists preferred_time text;

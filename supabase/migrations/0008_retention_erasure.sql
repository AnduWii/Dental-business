-- =====================================================================
-- 0008 · Make deletion match what the Privacy Policy and DPA promise
--
--   * purge_old_conversations only removed status = 'closed', and nothing in
--     the app sets that status, so nothing was ever purged. It now goes by the
--     last message, whatever the status, and also clears the copies of the
--     caller's words and number in notifications and call_events.
--   * erase_patient left the caller's number in call_events and their words in
--     notifications (both foreign keys are ON DELETE SET NULL).
--   * Website contact messages move out of the append-only audit_log, where a
--     person's details could never be deleted.
--   * Push subscriptions can no longer be inserted by a client for another
--     clinic (0005 has the same rule; this covers a database where the first
--     version of 0005 was run).
--
-- THIS DELETES DATA: the monthly pg_cron job will start removing conversations
-- with no message for 365 days. Preview what the first run would remove with:
--   select count(*) from conversations where last_message_at < now() - interval '365 days';
-- Hand-apply in the Supabase SQL editor, then record it in CLAUDE.md. Safe to
-- run twice.
-- =====================================================================

create table if not exists contact_messages (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  email       text not null,
  business    text,
  phone       text,
  topic       text not null,
  message     text not null,
  created_at  timestamptz not null default now()
);
create index if not exists contact_messages_created_idx on contact_messages(created_at desc);
-- No policies on purpose: only the service role (the form and /admin) uses it.
alter table contact_messages enable row level security;

create or replace function purge_old_conversations(p_days int default 365)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  cutoff  timestamptz := now() - make_interval(days => p_days);
  deleted integer;
begin
  if p_days is null or p_days < 30 then
    raise exception 'p_days must be at least 30';
  end if;

  -- First, while the link to the conversation still exists.
  delete from notifications
   where created_at < cutoff
      or conversation_id in (select id from conversations where last_message_at < cutoff);
  delete from call_events where occurred_at < cutoff;

  with gone as (
    delete from conversations where last_message_at < cutoff returning 1
  )
  select count(*) into deleted from gone;

  -- Callers with nothing left. Opted-out numbers stay, so STOP keeps working.
  delete from patients p
   where p.last_contact_at < cutoff
     and not p.opted_out
     and not exists (select 1 from conversations c where c.patient_id = p.id);

  delete from contact_messages where created_at < cutoff;
  return deleted;
end; $$;

create or replace function erase_patient(p_clinic uuid, p_phone text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from notifications n
   using conversations c, patients p
   where n.conversation_id = c.id
     and c.patient_id = p.id
     and p.clinic_id = p_clinic
     and p.phone = p_phone;
  delete from call_events where clinic_id = p_clinic and from_number = p_phone;
  -- Conversations, messages and appointments cascade from the patient.
  delete from patients where clinic_id = p_clinic and phone = p_phone;
end; $$;

revoke all on function erase_patient(uuid, text) from public, anon, authenticated;
revoke all on function purge_old_conversations(int) from public, anon, authenticated;

do $$ begin
  if to_regclass('public.push_subscriptions') is not null then
    drop policy if exists "own push subscriptions" on push_subscriptions;
    drop policy if exists "own push subscriptions read" on push_subscriptions;
    drop policy if exists "own push subscriptions delete" on push_subscriptions;
    create policy "own push subscriptions read" on push_subscriptions
      for select using (user_id = auth.uid());
    create policy "own push subscriptions delete" on push_subscriptions
      for delete using (user_id = auth.uid());
  end if;
end $$;

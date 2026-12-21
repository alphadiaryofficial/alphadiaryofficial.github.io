-- Trade journal: end-to-end encryption of the synced journal.
-- Run after 20261221000000_accounts_sync_payments.sql (SQL Editor → New query → paste → Run).
-- Safe to run again.
--
-- How it works
--   Each user's journal is encrypted in their browser with a random 256-bit data key (AES-GCM)
--   before it is uploaded. The data key itself is stored here only in locked ("wrapped") form:
--     wrapped   the data key encrypted with a key derived from the user's passphrase (PBKDF2-SHA256)
--     rwrapped  the data key encrypted with a key derived from their recovery key
--   The passphrase and recovery key never leave the device, so the server, the app's owner
--   and Supabase can't read any journal. A user who loses both can't get the cloud copy back:
--   they start over from a device that still has the journal.

create table if not exists public.vaults (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  kid         text not null,          -- id of the data key: changes only when the user starts over
  salt        text not null,
  iter        integer not null,
  wrapped     text not null,
  rsalt       text not null,
  riter       integer not null,
  rwrapped    text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.vaults enable row level security;
drop policy if exists "own vault" on public.vaults;
create policy "own vault" on public.vaults for select to authenticated using (auth.uid() = user_id);

-- Create the vault, re-lock the same key (new passphrase or new recovery key), or start over
-- with a new key. p_expect_kid is the key id this device last saw (null if none): if another
-- device changed the vault meanwhile, this fails with "conflict" instead of overwriting it.
-- Starting over with a new key deletes the old cloud journal, which nobody could read any more.
create or replace function public.save_vault(
  p_kid text, p_expect_kid text,
  p_salt text default null, p_iter integer default null, p_wrapped text default null,
  p_rsalt text default null, p_riter integer default null, p_rwrapped text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  cur text;
begin
  if uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  select kid into cur from vaults where user_id = uid for update;
  if cur is distinct from p_expect_kid then
    raise exception 'conflict' using errcode = '40001', detail = coalesce(cur, '');
  end if;
  if p_kid = cur then
    update vaults set
      salt = coalesce(p_salt, salt), iter = coalesce(p_iter, iter), wrapped = coalesce(p_wrapped, wrapped),
      rsalt = coalesce(p_rsalt, rsalt), riter = coalesce(p_riter, riter), rwrapped = coalesce(p_rwrapped, rwrapped),
      updated_at = now()
    where user_id = uid;
    return;
  end if;
  if p_kid is null or p_salt is null or p_iter is null or p_wrapped is null
     or p_rsalt is null or p_riter is null or p_rwrapped is null then
    raise exception 'incomplete vault';
  end if;
  if p_iter < 100000 then raise exception 'too few iterations'; end if;
  delete from journals where user_id = uid;
  insert into vaults (user_id, kid, salt, iter, wrapped, rsalt, riter, rwrapped)
  values (uid, p_kid, p_salt, p_iter, p_wrapped, p_rsalt, p_riter, p_rwrapped)
  on conflict (user_id) do update set
    kid = excluded.kid, salt = excluded.salt, iter = excluded.iter, wrapped = excluded.wrapped,
    rsalt = excluded.rsalt, riter = excluded.riter, rwrapped = excluded.rwrapped,
    created_at = now(), updated_at = now();
end $$;

-- Saving now only accepts an encrypted journal ({"e2e":1,"kid":…,"d":…}) locked with the
-- user's current key, so a plain-text journal can never be stored, even by mistake.
create or replace function public.save_journal(p_data jsonb, p_base bigint, p_device text default null)
returns bigint
language plpgsql security definer set search_path = public as $$
declare
  uid   uuid := auth.uid();
  cur   bigint;
  until timestamptz;
  vkid  text;
begin
  if uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  select pro_until into until from profiles where id = uid;
  if until is null or until < now() then
    raise exception 'plan expired' using errcode = 'P0001', hint = 'Renew your plan to keep syncing';
  end if;
  select kid into vkid from vaults where user_id = uid;
  if vkid is null or jsonb_typeof(p_data -> 'd') is distinct from 'string' then
    raise exception 'not encrypted' using errcode = 'P0001';
  end if;
  if p_data ->> 'kid' is distinct from vkid then
    raise exception 'key changed' using errcode = 'P0001', detail = vkid;
  end if;
  if octet_length(p_data::text) > 25 * 1024 * 1024 then raise exception 'journal too large'; end if;
  select version into cur from journals where user_id = uid for update;
  if cur is null then
    if coalesce(p_base, 0) <> 0 then raise exception 'conflict' using errcode = '40001', detail = '0'; end if;
    insert into journals (user_id, data, version, device) values (uid, p_data, 1, p_device);
    return 1;
  end if;
  if p_base is distinct from cur then
    raise exception 'conflict' using errcode = '40001', detail = cur::text;
  end if;
  update journals set data = p_data, version = cur + 1, device = p_device, updated_at = now() where user_id = uid;
  return cur + 1;
end $$;

-- Deleting your cloud copy also deletes the locked key, so you can start fresh with a new passphrase
create or replace function public.delete_my_journal() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '28000'; end if;
  delete from journals where user_id = auth.uid();
  delete from vaults where user_id = auth.uid();
end $$;

revoke all on function public.save_vault(text, text, text, integer, text, text, integer, text) from public, anon;
grant execute on function public.save_vault(text, text, text, integer, text, text, integer, text) to authenticated;
revoke all on function public.save_journal(jsonb, bigint, text) from public, anon;
grant execute on function public.save_journal(jsonb, bigint, text) to authenticated;
revoke all on function public.delete_my_journal() from public, anon;
grant execute on function public.delete_my_journal() to authenticated;

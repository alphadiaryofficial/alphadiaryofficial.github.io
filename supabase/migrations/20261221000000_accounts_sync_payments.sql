-- Trade journal: accounts, cloud sync and Razorpay payments.
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste this file → Run.
--
-- Tables
--   profiles  one row per user: email, plan and the date Pro access runs until (pro_until)
--   journals  one row per user: the whole journal as JSON, with a version number for safe syncing
--   payments  every Razorpay order and whether it was paid
-- Users can read only their own rows. They can't change pro_until or payments themselves:
-- writes go through the functions below, and payments are credited only by the server.

-- Free trial for new sign-ups, in days. Change it here before running, or later in handle_new_user().
-- (A trial gives full Pro access, including cloud sync.)

create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  plan        text,
  pro_until   timestamptz,
  created_at  timestamptz not null default now()
);

create table if not exists public.journals (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  data        jsonb not null,
  version     bigint not null default 1,
  device      text,
  updated_at  timestamptz not null default now()
);

create table if not exists public.payments (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  order_id    text not null unique,
  payment_id  text unique,
  plan        text not null,
  amount      integer not null,          -- in paise
  currency    text not null default 'INR',
  days        integer not null,
  status      text not null default 'created' check (status in ('created', 'paid')),
  created_at  timestamptz not null default now(),
  paid_at     timestamptz
);
create index if not exists payments_user_idx on public.payments (user_id);

alter table public.profiles enable row level security;
alter table public.journals enable row level security;
alter table public.payments enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for select to authenticated using (auth.uid() = id);
drop policy if exists "own journal" on public.journals;
create policy "own journal" on public.journals for select to authenticated using (auth.uid() = user_id);
drop policy if exists "own payments" on public.payments;
create policy "own payments" on public.payments for select to authenticated using (auth.uid() = user_id);

-- A profile with a free trial for every new user
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, plan, pro_until)
  values (new.id, new.email, 'trial', now() + interval '14 days')
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Save the journal. p_base is the version this device last saw: if the cloud copy has moved on
-- (another device saved meanwhile) it fails with "conflict" instead of overwriting it.
-- Needs an active plan or trial; reading your own journal always works, so nobody loses access to their data.
create or replace function public.save_journal(p_data jsonb, p_base bigint, p_device text default null)
returns bigint
language plpgsql security definer set search_path = public as $$
declare
  uid   uuid := auth.uid();
  cur   bigint;
  until timestamptz;
begin
  if uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  select pro_until into until from profiles where id = uid;
  if until is null or until < now() then
    raise exception 'plan expired' using errcode = 'P0001', hint = 'Renew your plan to keep syncing';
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

-- Delete your cloud copy (the journal on your devices stays)
create or replace function public.delete_my_journal() returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '28000'; end if;
  delete from journals where user_id = auth.uid();
end $$;

-- Mark an order paid and extend Pro. Called only by the payment functions (service role).
-- Safe to call twice for the same order: the second call changes nothing.
create or replace function public.credit_payment(p_order text, p_payment text) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare
  p     payments%rowtype;
  until timestamptz;
begin
  select * into p from payments where order_id = p_order for update;
  if not found then raise exception 'unknown order %', p_order; end if;
  if p.status = 'paid' then
    select pro_until into until from profiles where id = p.user_id;
    return until;
  end if;
  update payments set status = 'paid', payment_id = p_payment, paid_at = now() where id = p.id;
  insert into profiles (id, plan, pro_until) values (p.user_id, p.plan, now() + make_interval(days => p.days))
  on conflict (id) do update
    set plan = excluded.plan,
        pro_until = greatest(coalesce(profiles.pro_until, now()), now()) + make_interval(days => p.days)
  returning pro_until into until;
  return until;
end $$;

revoke all on function public.save_journal(jsonb, bigint, text) from public, anon;
grant execute on function public.save_journal(jsonb, bigint, text) to authenticated;
revoke all on function public.delete_my_journal() from public, anon;
grant execute on function public.delete_my_journal() to authenticated;
revoke all on function public.credit_payment(text, text) from public, anon, authenticated;
grant execute on function public.credit_payment(text, text) to service_role;
revoke all on function public.handle_new_user() from public, anon, authenticated;

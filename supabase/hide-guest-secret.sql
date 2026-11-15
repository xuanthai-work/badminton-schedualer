-- TASK-79: move guest_secret out of the publicly readable match_guests table.
-- Safe to re-run. Run in the Supabase SQL Editor.
begin;

-- 1. Private secrets table: RLS on, no policies, no grants => only
--    security definer functions (owner) can read/write it.
create table if not exists public.match_guest_secrets (
  match_id uuid not null,
  guest_id text not null,
  secret text not null,
  primary key (match_id, guest_id),
  foreign key (match_id, guest_id)
    references public.match_guests (match_id, guest_id) on delete cascade
);

alter table public.match_guest_secrets enable row level security;
revoke all on public.match_guest_secrets from anon, authenticated;

-- 2. Copy existing secrets (only while the old column still exists).
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'match_guests'
      and column_name = 'guest_secret'
  ) then
    insert into public.match_guest_secrets (match_id, guest_id, secret)
    select g.match_id, g.guest_id, g.guest_secret
    from public.match_guests g
    on conflict (match_id, guest_id) do nothing;
  end if;
end $$;

-- 3. guest_rsvp now reads/writes the secret from the private table.
create or replace function public.guest_rsvp(
  p_match_id uuid,
  p_guest_id text,
  p_name text,
  p_status text,
  p_secret text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  match_status text;
  is_locked boolean;
  clean_guest text := nullif(trim(p_guest_id), '');
  clean_name text := nullif(trim(p_name), '');
  current_yes_count int;
  guest_exists boolean;
  existing_secret text;
  effective_secret text;
  is_match_host boolean;
begin
  if clean_guest is null or clean_name is null then
    raise exception 'invalid_guest';
  end if;
  if p_status not in ('yes', 'no') then
    raise exception 'invalid_status';
  end if;

  select m.status, coalesce(m.rsvp_locked, false), (m.created_by = auth.uid())
    into match_status, is_locked, is_match_host
  from public.matches m where m.id = p_match_id;

  if match_status is null then
    raise exception 'match_not_found';
  end if;
  if match_status <> 'open' then
    raise exception 'match_closed';
  end if;

  select exists (
    select 1 from public.match_guests g
    where g.match_id = p_match_id and g.guest_id = clean_guest
  ) into guest_exists;

  select s.secret into existing_secret
  from public.match_guest_secrets s
  where s.match_id = p_match_id and s.guest_id = clean_guest;

  if is_locked is true and not guest_exists and is_match_host is not true then
    raise exception 'registration_locked';
  end if;

  -- Existing guest: only the host, the signed-in owner, or a matching secret
  -- may modify the row. A new guest always gets a server-generated secret.
  if guest_exists then
    if (auth.uid() is not null and clean_guest = auth.uid()::text)
       or (is_match_host is true)
       or (p_secret is not null and existing_secret is not null
           and p_secret = existing_secret) then
      effective_secret := existing_secret;
    else
      raise exception 'unauthorized_guest';
    end if;
  else
    effective_secret := gen_random_uuid()::text;
  end if;

  if p_status = 'yes' then
    select count(*) into current_yes_count
    from public.match_guests
    where match_id = p_match_id
      and status = 'yes'
      and guest_id <> clean_guest;

    if current_yes_count >= 20 then
      raise exception 'match_full';
    end if;

    if exists (
      select 1 from public.match_guests
      where match_id = p_match_id
        and status = 'yes'
        and guest_id <> clean_guest
        and lower(trim(name)) = lower(clean_name)
    ) then
      raise exception 'duplicate_name';
    end if;
  end if;

  if length(clean_name) > 60 then
    clean_name := left(clean_name, 60);
  end if;

  insert into public.match_guests (match_id, guest_id, name, status, updated_at)
  values (p_match_id, clean_guest, clean_name, p_status, now())
  on conflict (match_id, guest_id) do update set
    name = excluded.name,
    status = excluded.status,
    updated_at = now();

  if effective_secret is not null then
    insert into public.match_guest_secrets (match_id, guest_id, secret)
    values (p_match_id, clean_guest, effective_secret)
    on conflict (match_id, guest_id) do nothing;
  end if;

  return jsonb_build_object('status', p_status, 'name', clean_name, 'secret', effective_secret);
end;
$$;

grant execute on function public.guest_rsvp(uuid, text, text, text, text) to anon, authenticated;

-- 4. Dead RPC (no client calls it).
drop function if exists public.guest_submit_payment(uuid, text, text);
drop function if exists public.guest_submit_payment(uuid, text);

-- 5. Drop the exposed column (secrets were copied in step 2).
alter table public.match_guests drop column if exists guest_secret;

commit;

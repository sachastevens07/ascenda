-- Launch list (8 December 2026). Email addresses from the "Tell me at launch" form on evoluma.app.
-- Paste once into the Supabase SQL editor. Safe to run again.
--
-- What it does:
--   * a launch_list table (email, where they signed up, when, and when we emailed them);
--   * Row Level Security on, with no policies, so nobody can read or change it through the API;
--   * one function, join_launch_list, that the website calls to add an address. It checks the
--     address, stores it in lower case, and quietly ignores duplicates. It can't read anything back.
--
-- After the launch email has gone out, delete the addresses (the site promises this):
--   delete from public.launch_list where notified_at is not null;

create table if not exists public.launch_list (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source text not null default 'website',
  created_at timestamptz not null default now(),
  notified_at timestamptz
);

alter table public.launch_list enable row level security;
revoke all on public.launch_list from anon, authenticated;

create or replace function public.join_launch_list(p_email text, p_source text default 'website')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  e text := lower(trim(coalesce(p_email, '')));
begin
  if length(e) < 6 or length(e) > 254 or e !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'invalid_email' using errcode = '22023';
  end if;
  insert into public.launch_list (email, source)
  values (e, left(coalesce(nullif(trim(p_source), ''), 'website'), 40))
  on conflict (email) do nothing;
end;
$$;

revoke all on function public.join_launch_list(text, text) from public;
grant execute on function public.join_launch_list(text, text) to anon, authenticated;

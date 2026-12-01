-- Launch fixes (1 December 2026), from supabase/launch_check.sql.
-- Never deletes sessions, sets, enrolments or any other workout history.
-- 1. Removes the old cycle-notes columns (deletes any old cycle notes; decided in R1).
-- 2. Drops machine_scan_misses (Scan a machine was removed).
-- 3. Creates checkpoint_results (start vs now at checkpoint weeks) and empty routine_paths /
--    routine_path_steps. Replaces the old paths.sql, which would re-add November challenges,
--    an old date rule and a path built from old routine ids. Challenges are not touched.
-- Safe to run again.

begin;

-- 1. Cycle notes (same as remove_cycle_notes.sql)
drop trigger if exists on_cycle_tracking_changed on public.profiles;
drop function if exists public.record_cycle_consent();
alter table public.sessions drop constraint if exists sessions_cycle_phase_check;
alter table public.sessions drop column if exists cycle_phase;
alter table public.profiles drop column if exists cycle_consent_at;
alter table public.profiles drop column if exists cycle_tracking_enabled;

-- 2. Scan a machine leftovers (same as ai7_drop_scan.sql)
drop table if exists public.machine_scan_misses;

-- 3. Checkpoints and paths (from paths.sql, without challenges or seed rows)
alter table public.routine_weeks add column if not exists is_checkpoint boolean not null default false;

create table if not exists public.routine_paths (
  id text primary key,
  name text not null,
  description text not null,
  cover_image_id text references public.images (id) on delete set null,
  is_pro boolean not null default true,
  sort_order smallint not null default 0
);

create table if not exists public.routine_path_steps (
  path_id text not null references public.routine_paths (id) on delete cascade,
  routine_id text not null references public.routines (id) on delete cascade,
  step_order smallint not null check (step_order between 1 and 20),
  primary key (path_id, step_order)
);
create unique index if not exists routine_path_steps_path_routine_idx
  on public.routine_path_steps (path_id, routine_id);

create table if not exists public.checkpoint_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  enrolment_id uuid not null references public.routine_enrolments (id) on delete cascade,
  exercise_id text not null references public.exercises (id),
  week smallint not null check (week between 1 and 16),
  weight_kg numeric,
  reps smallint,
  recorded_at timestamptz not null default now()
);
create unique index if not exists checkpoint_results_enrolment_week_exercise_idx
  on public.checkpoint_results (enrolment_id, week, exercise_id);
create index if not exists checkpoint_results_user_idx
  on public.checkpoint_results (user_id, recorded_at desc);

alter table public.routine_paths enable row level security;
alter table public.routine_path_steps enable row level security;
alter table public.checkpoint_results enable row level security;

drop policy if exists "Signed-in users can read paths" on public.routine_paths;
create policy "Signed-in users can read paths" on public.routine_paths
  for select to authenticated using (true);
drop policy if exists "Signed-in users can read path steps" on public.routine_path_steps;
create policy "Signed-in users can read path steps" on public.routine_path_steps
  for select to authenticated using (true);

drop policy if exists "Users can read their own checkpoint results" on public.checkpoint_results;
create policy "Users can read their own checkpoint results" on public.checkpoint_results
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Users can write their own checkpoint results" on public.checkpoint_results;
create policy "Users can write their own checkpoint results" on public.checkpoint_results
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Users can update their own checkpoint results" on public.checkpoint_results;
create policy "Users can update their own checkpoint results" on public.checkpoint_results
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select on public.routine_paths to authenticated;
grant select on public.routine_path_steps to authenticated;
grant select, insert, update on public.checkpoint_results to authenticated;

commit;

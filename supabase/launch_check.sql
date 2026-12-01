-- Launch check (1 December 2026). Read-only: changes nothing.
-- Paste into the Supabase SQL editor (production project) and run.
-- It lists only problems, with the file to paste. One row saying "All good" means nothing is missing.

with
-- 1. Every table the app or an Edge Function reads or writes.
used_tables(tbl, file) as (values
  ('profiles','profiles.sql'), ('exercises','exercises.sql'), ('sessions','sessions.sql'), ('sets','sessions.sql'),
  ('user_exercise_swaps','sessions.sql'), ('programmes','programmes.sql'), ('programme_days','programmes.sql'),
  ('routines','routines.sql'), ('routine_days','routines.sql'), ('routine_day_exercises','routines.sql'),
  ('routine_enrolments','routines.sql'), ('custom_workouts','custom_workouts.sql'),
  ('custom_workout_exercises','custom_workouts.sql'), ('planned_sessions','planned_sessions.sql'),
  ('milestones','activity.sql'), ('progress_photos','activity.sql'), ('images','images_manifest.sql'),
  ('confidence_history','level_up.sql'), ('level_challenges','level_up.sql'),
  ('routine_paths','launch_fixes_dec1.sql'), ('checkpoint_results','launch_fixes_dec1.sql'), ('challenge_participants','challenges_h8.sql'),
  ('user_achievements','achievements_h6.sql'), ('quotes','quotes_n7.sql'), ('learn_articles','learn_n6.sql'),
  ('learn_links','learn_n6.sql'), ('article_reads','learn_n6.sql'), ('blocks','blocks.sql'),
  ('block_targets','blocks.sql'), ('exercise_notes','exercise_notes_x4.sql'),
  ('exercise_rest_prefs','exercise_notes_x4.sql'), ('subscriptions','subscriptions_p1.sql'),
  ('referrals','referrals_x6.sql'), ('media_usage','workoutx_m1.sql'), ('cardio_logs','cardio_w2.sql'),
  ('recipe_favourites','food_f2.sql'), ('shopping_list_items','food_f5.sql'), ('ai_usage','ai1.sql'),
  ('ai_quota','ai1.sql'), ('ai_conversations','ai7_coach.sql'), ('ai_messages','ai7_coach.sql'),
  ('coach_preferences','ai7_coach.sql'), ('monthly_recaps','ai5.sql'), ('health_consents','group8_health.sql'),
  ('period_logs','period_log_l9.sql')
),
-- 2. One column from each later file that adds columns.
used_columns(tbl, col, file) as (values
  ('sessions','duration_seconds','activity.sql'), ('profiles','main_goals','main_goals.sql'),
  ('profiles','session_reminders','reminders.sql'), ('profiles','marketing_opt_in','reminders.sql'),
  ('planned_sessions','reminder_time','reminders.sql'), ('profiles','hide_streak','streak_h1.sql'),
  ('profiles','photos_enabled','photos_h7.sql'), ('challenge_participants','start_date','challenges_h8.sql'),
  ('profiles','hide_quote','quotes_n7.sql'), ('profiles','weight_unit','profile_d8.sql'),
  ('profiles','theme_preference','theme_preference.sql'), ('routines','progression_note','n2_routines.sql'),
  ('images','kind','images_manifest.sql'), ('profiles','gym_experience','gym_experience_g1.sql'),
  ('routines','is_active','routines_is_active.sql'), ('planned_sessions','session_kind','complete_week_w5.sql'),
  ('exercises','workoutx_id','workoutx_m1.sql'), ('profiles','onboarding_answers','onboarding_x5.sql'),
  ('profiles','age_band','onboarding_x5.sql'), ('profiles','cardio_preference','onboarding_x5.sql'),
  ('profiles','disclaimer_version','disclaimer.sql'), ('profiles','hide_achievements','achievements_h6.sql'),
  ('profiles','referral_code','referrals_x6.sql'), ('ai_conversations','context_type','ai7_coach.sql'),
  ('profiles','hide_macros','food_f2.sql'), ('sessions','logged_after','cardio_w8.sql'),
  ('custom_workouts','cardio_plan','cardio_w8.sql'), ('routines','weekly_plan','weekly_plan.sql'),
  ('profiles','hide_checkin','group8_health.sql'), ('profiles','life_stage','group8_health.sql'),
  ('sessions','lighter_session','group8_health.sql'), ('sessions','session_feel','session_feel_b2.sql'),
  ('sets','set_type','sets_l5.sql')
),
-- 3. Functions the app calls.
used_functions(fn, file) as (values
  ('delete_own_account','period_log_l9.sql'), ('has_ascenda_pro','subscriptions_p1.sql'),
  ('claim_referral','referrals_x6.sql')
),
problems(area, item, problem, fix) as (
  select 'Table', t.tbl, 'missing', 'Paste supabase/' || t.file
  from used_tables t
  where to_regclass('public.' || t.tbl) is null

  union all
  select 'Column', c.tbl || '.' || c.col, 'missing', 'Paste supabase/' || c.file
  from used_columns c
  where to_regclass('public.' || c.tbl) is not null
    and not exists (
      select 1 from information_schema.columns ic
      where ic.table_schema = 'public' and ic.table_name = c.tbl and ic.column_name = c.col)

  union all
  select 'Function', f.fn || '()', 'missing', 'Paste supabase/' || f.file
  from used_functions f
  where not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = f.fn)

  union all
  select 'Function', 'delete_own_account()', 'old version: does not delete period logs and health consents',
         'Paste supabase/period_log_l9.sql'
  where exists (
      select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname = 'delete_own_account')
    and not exists (
      select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.proname = 'delete_own_account' and p.prosrc ilike '%period_logs%')

  union all
  select 'Age 16+', 'profiles.age_band', 'does not allow 16_17 yet', 'Paste supabase/age_16_plus.sql'
  where to_regclass('public.profiles') is not null
    and not exists (
      select 1 from pg_constraint
      where conname = 'profiles_age_band_check' and pg_get_constraintdef(oid) like '%16_17%')

  union all
  select 'Removed', 'cycle notes', 'old cycle columns still there', 'Paste supabase/launch_fixes_dec1.sql'
  where exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and ((table_name = 'sessions' and column_name = 'cycle_phase')
        or (table_name = 'profiles' and column_name in ('cycle_tracking_enabled', 'cycle_consent_at'))))

  union all
  select 'Removed', 'machine_scan_misses', 'old table still there', 'Paste supabase/launch_fixes_dec1.sql'
  where to_regclass('public.machine_scan_misses') is not null

  union all
  select 'Security', c.relname, 'Row Level Security is OFF: any signed-in user could read it',
         'Tell Claude the table name'
  from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity

  union all
  select 'Storage', b.name, 'bucket missing',
         case b.name when 'progress-photos' then 'Paste supabase/activity.sql (bucket part)'
                     when 'routine-covers' then 'Paste supabase/routine_covers.sql'
                     else 'Paste supabase/exercises.sql (bucket part)' end
  from (values ('progress-photos'), ('routine-covers'), ('exercise-media')) as b(name)
  where not exists (select 1 from storage.buckets sb where sb.id = b.name)

  union all
  select 'Storage', 'progress-photos', 'bucket is PUBLIC: photos must be private',
         'Supabase, Storage, progress-photos, Edit bucket, turn Public off'
  where exists (select 1 from storage.buckets where id = 'progress-photos' and public)

  union all
  select 'Retention', 'pg_cron', 'extension not switched on',
         'Database, Extensions, enable pg_cron, then paste supabase/retention_jobs.sql'
  where not exists (select 1 from pg_extension where extname = 'pg_cron')

  union all
  select 'Retention', 'cleanup jobs', 'Coach chat and AI usage clean-up jobs are not scheduled',
         'Paste supabase/retention_jobs.sql'
  where exists (select 1 from pg_extension where extname = 'pg_cron')
    and coalesce((xpath('/row/n/text()', query_to_xml(
          'select count(*) as n from cron.job where jobname in (''evoluma-purge-coach-chats'', ''evoluma-purge-ai-usage'') and active',
          false, true, '')))[1]::text::int, 0) < 2
)
select area, item, problem, fix from problems
union all
select 'All good', '', 'Nothing missing', '' where not exists (select 1 from problems)
order by 1, 2;

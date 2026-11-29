-- Retention jobs (29 November 2026). Paste into Supabase > SQL Editor after review.
-- Safe to run again. Never touches sessions, sets or any other workout history.
--
-- Why: the privacy policy says Coach chats are kept 30 days and Coach usage logs 12 months.
-- Until now old chats were only removed when that same person sent a new Coach message,
-- so someone who stopped using Coach kept her chats forever. These jobs run every night.
--
-- If the first line errors, switch on pg_cron in Database > Extensions, then run the rest.

create extension if not exists pg_cron;

-- 03:15 UTC every night: Coach chats older than 30 days (their messages go with them,
-- ai_messages cascades from ai_conversations).
select cron.schedule(
  'evoluma-purge-coach-chats',
  '15 3 * * *',
  $$delete from public.ai_conversations where created_at < now() - interval '30 days'$$
);

-- 03:20 UTC every night: Coach usage logs (token counts, no message text) older than 12 months,
-- and daily fair-use counters older than 7 days.
select cron.schedule(
  'evoluma-purge-ai-usage',
  '20 3 * * *',
  $$
    delete from public.ai_usage where created_at < now() - interval '12 months';
    delete from public.ai_quota where period_start < (now() - interval '7 days')::date;
  $$
);

-- Check they're scheduled:
-- select jobname, schedule, active from cron.job where jobname like 'evoluma-%';

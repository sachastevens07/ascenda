-- Minimum age 16 (decided 29 November 2026). Paste into Supabase > SQL Editor after review.
-- Safe to run again. Changes one rule on one column; touches no other data or history.
-- Allows the new '16_17' age range. Under 16 is still never stored.

alter table public.profiles drop constraint if exists profiles_age_band_check;
alter table public.profiles add constraint profiles_age_band_check check (
  age_band is null
  or age_band in ('16_17', '18_24', '25_34', '35_44', '45_54', '55_plus')
);

comment on column public.profiles.age_band is
  'Age range only, never a date of birth. 16_17 turns on the under-18 protected mode in the app and Coach. Under 16 is never written.';

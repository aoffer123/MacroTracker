-- Additive migration for logged-meal grouping. Safe for existing diary records.
-- Run in the Supabase SQL Editor BEFORE deploying this updated application.
-- Existing ingredient entries retain their values and appear as individual items.
alter table public.entries add column if not exists meal_group_id text;
alter table public.entries add column if not exists meal_name text;
alter table public.entries add column if not exists meal_servings double precision;
alter table public.entries add column if not exists source_meal_id text;
create index if not exists entries_meal_group_idx
  on public.entries (user_id, meal_group_id) where meal_group_id is not null;

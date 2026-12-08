-- Add serving yield to existing saved meals without touching their ingredients.
-- Existing meals get 1 serving, preserving how they were logged before.
-- Run this in the production Supabase SQL Editor BEFORE deploying the app update.
alter table public.meals
  add column if not exists servings integer not null default 1
    check (servings between 1 and 1000);

-- ============================================================
-- Plateful database setup
-- Paste this whole file into Supabase → SQL Editor → Run.
-- Safe to run more than once.
-- ============================================================

-- ---------- Profiles (one per login) ----------
create table if not exists public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  display_name   text not null default '',
  calorie_goal   double precision not null default 2000 check (calorie_goal >= 0),
  protein_goal   double precision not null default 150  check (protein_goal >= 0),
  carb_goal      double precision not null default 200  check (carb_goal >= 0),
  fat_goal       double precision not null default 65   check (fat_goal >= 0),
  weight         double precision check (weight > 0),
  target_weight  double precision check (target_weight > 0),
  created_at     timestamptz not null default now()
);

-- ---------- Saved foods ----------
create table if not exists public.foods (
  id               text primary key,
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name             text not null check (length(trim(name)) > 0),
  serving_amount   double precision not null check (serving_amount > 0),
  serving_unit     text not null,
  calories         double precision not null check (calories >= 0),
  protein          double precision not null check (protein >= 0),
  carbs            double precision not null check (carbs >= 0),
  fat              double precision not null check (fat >= 0),
  calories_manual  boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists foods_user_idx on public.foods (user_id);

-- ---------- Saved meals (items stored as JSON) ----------
create table if not exists public.meals (
  id          text primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (length(trim(name)) > 0),
  items       jsonb not null default '[]'::jsonb,
  servings    integer not null default 1 check (servings between 1 and 1000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
-- For databases created before the servings feature, run the separate
-- supabase/meal_servings.sql migration before deploying updated app code.
create index if not exists meals_user_idx on public.meals (user_id);

-- ---------- Diary entries ----------
create table if not exists public.entries (
  id          text primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date        date not null,
  meal_type   text not null check (meal_type in ('breakfast', 'lunch', 'dinner', 'snacks')),
  food_id     text,
  food        jsonb not null,
  quantity    double precision not null check (quantity > 0),
  unit        text not null,
  nutrition   jsonb not null,
  meal_group_id text,
  meal_name text,
  meal_servings double precision check (meal_servings > 0),
  source_meal_id text,
  created_at  timestamptz not null default now()
);
create index if not exists entries_user_date_idx on public.entries (user_id, date);
create index if not exists entries_meal_group_idx on public.entries (user_id, meal_group_id) where meal_group_id is not null;
-- Existing cloud databases must run supabase/diary_meal_groups.sql first.

-- ---------- Security: everyone only sees their own rows ----------
alter table public.profiles enable row level security;
alter table public.foods    enable row level security;
alter table public.meals    enable row level security;
alter table public.entries  enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists "own foods" on public.foods;
create policy "own foods" on public.foods
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "own meals" on public.meals;
create policy "own meals" on public.meals
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "own entries" on public.entries;
create policy "own entries" on public.entries
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ---------- Latest Macro Quiz recommendation ----------
-- Latest Macro Quiz recommendation (one result per authenticated account).
-- Safe to run on an existing Plateful database; does not modify other tables.
create table if not exists public.macro_quiz_results (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  answers       jsonb not null check (jsonb_typeof(answers) = 'object'),
  result        jsonb not null check (jsonb_typeof(result) = 'object'),
  calculated_at timestamptz not null default now(),
  applied_at    timestamptz
);

alter table public.macro_quiz_results enable row level security;

drop policy if exists "own macro quiz result" on public.macro_quiz_results;
create policy "own macro quiz result" on public.macro_quiz_results
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.macro_quiz_results to authenticated;

-- ---------- Let a signed-in user delete their own account ----------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

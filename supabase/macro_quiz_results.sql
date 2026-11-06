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

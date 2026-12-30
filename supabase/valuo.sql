create table if not exists public.valuo_estados (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  actualizado timestamptz not null default now()
);
alter table public.valuo_estados enable row level security;
drop policy if exists "propio" on public.valuo_estados;
create policy "propio" on public.valuo_estados for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.valuo_estados to authenticated;

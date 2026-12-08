-- Entrega 3: avance de lectura. Privado por defecto; cada integrante decide si lo comparte (share_progress).

alter table public.user_books
  add column current_page   integer check (current_page between 0 and 20000),
  add column share_progress boolean not null default false;

-- Historial de avances (base para rachas y estadísticas). Solo lo ve su dueño.
create table public.progress_logs (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  book_id    uuid not null references public.books (id) on delete cascade,
  page       integer not null check (page between 0 and 20000),
  logged_at  timestamptz not null default now()
);
create index progress_logs_user_book_idx on public.progress_logs (user_id, book_id, logged_at desc);

alter table public.progress_logs enable row level security;

create policy "progress_logs: lee el dueño activo"
  on public.progress_logs for select to authenticated
  using (user_id = (select auth.uid()) and (select private.is_active_member()));

create policy "progress_logs: agrega el dueño activo"
  on public.progress_logs for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_active_member()));

revoke all on public.progress_logs from anon, authenticated;
grant select, insert on public.progress_logs to authenticated;
grant select, insert, update, delete on public.progress_logs to service_role;

-- Avance compartido de un libro: solo devuelve a quienes activaron share_progress y
-- solo los campos de avance (nunca calificación ni fechas). La tabla sigue siendo privada.
create or replace function public.club_progress(p_book_id uuid)
returns table (
  user_id      uuid,
  full_name    text,
  username     text,
  avatar_path  text,
  status       public.reading_status,
  current_page integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.full_name, p.username, p.avatar_path, ub.status, ub.current_page
  from public.user_books ub
  join public.profiles p on p.id = ub.user_id and p.status = 'active'
  where ub.book_id = p_book_id
    and ub.share_progress
    and (select private.is_active_member())
  order by p.full_name
$$;

revoke all on function public.club_progress(uuid) from public, anon;
grant execute on function public.club_progress(uuid) to authenticated;

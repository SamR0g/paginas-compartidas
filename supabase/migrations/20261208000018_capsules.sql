-- Cápsula literaria: una carta sellada hasta una fecha. Personal ("para mi yo futuro") o para todo el club.
-- El texto no sale por la API hasta que llega open_at (ni siquiera para quien la escribió).
create table public.capsules (
  id         uuid primary key default gen_random_uuid(),
  author_id  uuid not null references public.profiles (id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 1 and 2000),
  open_at    timestamptz not null,
  for_club   boolean not null default false,
  created_at timestamptz not null default now(),
  check (open_at > created_at)
);
create index capsules_author_idx on public.capsules (author_id, open_at);

alter table public.capsules enable row level security;
create policy "capsules: crea integrante activo" on public.capsules for insert to authenticated
  with check ((select private.is_active_member()) and author_id = (select auth.uid()));
create policy "capsules: borra la autora o el staff" on public.capsules for delete to authenticated
  using (author_id = (select auth.uid()) or (select private.is_staff()));
-- Sin política de SELECT: todo se lee por capsules_list().
grant insert, delete on public.capsules to authenticated;
grant select, insert, update, delete on public.capsules to service_role;

create or replace function public.capsules_list()
returns table (id uuid, author_id uuid, author_name text, for_club boolean, open_at timestamptz,
               created_at timestamptz, opened boolean, body text)
language sql stable security definer set search_path = '' as $$
  select c.id, c.author_id, p.full_name, c.for_club, c.open_at, c.created_at, (c.open_at <= now()),
         case when c.open_at <= now() then c.body end
  from public.capsules c join public.profiles p on p.id = c.author_id
  where (select private.is_active_member())
    and (c.author_id = (select auth.uid()) or c.for_club)
  order by c.open_at desc
$$;
revoke all on function public.capsules_list() from public, anon;
grant execute on function public.capsules_list() to authenticated;

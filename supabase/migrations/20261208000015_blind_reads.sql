-- Lectura a ciegas: el libro queda oculto hasta la fecha de revelación; solo se ve una pista.
-- La tabla solo la lee el staff; el resto de integrantes pasa por la función, que no devuelve
-- el libro hasta que llega reveal_at (así el título no se filtra por la API).
create table public.blind_reads (
  id          uuid primary key default gen_random_uuid(),
  book_id     uuid not null references public.books (id) on delete cascade,
  hint        text not null check (char_length(btrim(hint)) between 1 and 300),
  reveal_at   timestamptz not null,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index blind_reads_reveal_idx on public.blind_reads (reveal_at desc);

alter table public.blind_reads enable row level security;
create policy "blind_reads: lee el staff" on public.blind_reads for select to authenticated using ((select private.is_staff()));
create policy "blind_reads: crea el staff" on public.blind_reads for insert to authenticated
  with check ((select private.is_staff()) and created_by = (select auth.uid()));
create policy "blind_reads: borra el staff" on public.blind_reads for delete to authenticated using ((select private.is_staff()));
grant select, insert, delete on public.blind_reads to authenticated;
grant select, insert, update, delete on public.blind_reads to service_role;

create or replace function public.blind_reads_list()
returns table (id uuid, hint text, reveal_at timestamptz, revealed boolean,
               book_id uuid, title text, authors text[], cover_url text)
language sql stable security definer set search_path = '' as $$
  select r.id, r.hint, r.reveal_at, (r.reveal_at <= now()) as revealed,
         case when r.reveal_at <= now() then b.id end,
         case when r.reveal_at <= now() then b.title end,
         case when r.reveal_at <= now() then b.authors end,
         case when r.reveal_at <= now() then b.cover_url end
  from public.blind_reads r join public.books b on b.id = r.book_id
  where (select private.is_active_member())
  order by r.reveal_at desc
$$;
revoke all on function public.blind_reads_list() from public, anon;
grant execute on function public.blind_reads_list() to authenticated;

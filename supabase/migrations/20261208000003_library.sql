-- Entrega 2: catálogo del club (books) y biblioteca personal (user_books).
-- El catálogo es compartido: cualquier integrante activo puede agregar libros.
-- La biblioteca personal es privada: solo la ve su dueño (el progreso compartido llega en una fase posterior).

create type public.reading_status as enum ('want_to_read', 'reading', 'read', 'abandoned');

create table public.books (
  id               uuid primary key default gen_random_uuid(),
  title            text not null check (char_length(btrim(title)) between 1 and 300),
  authors          text[] not null default '{}' check (cardinality(authors) <= 10),
  description      text check (char_length(description) <= 4000),
  cover_url        text check (cover_url ~ '^https://' and char_length(cover_url) <= 500),
  page_count       integer check (page_count between 1 and 20000),
  published_year   smallint check (published_year between 1000 and 2100),
  language         text check (char_length(language) between 2 and 10),
  isbn             text check (isbn ~ '^[0-9]{9}[0-9Xx]$|^[0-9]{13}$'),
  google_books_id  text check (char_length(google_books_id) <= 40),
  added_by         uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Evita duplicados en el catálogo (parcial: ambos campos son opcionales).
create unique index books_google_books_id_key on public.books (google_books_id) where google_books_id is not null;
create unique index books_isbn_key on public.books (isbn) where isbn is not null;
create index books_title_idx on public.books (lower(title));

create trigger books_touch_updated_at
  before update on public.books
  for each row execute function private.touch_updated_at();

create table public.user_books (
  user_id      uuid not null references public.profiles (id) on delete cascade,
  book_id      uuid not null references public.books (id) on delete cascade,
  status       public.reading_status not null default 'want_to_read',
  rating       smallint check (rating between 1 and 5),
  started_at   date,
  finished_at  date,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  primary key (user_id, book_id),
  check (finished_at is null or started_at is null or finished_at >= started_at)
);

create index user_books_book_idx on public.user_books (book_id);

create trigger user_books_touch_updated_at
  before update on public.user_books
  for each row execute function private.touch_updated_at();

alter table public.books enable row level security;
alter table public.user_books enable row level security;

-- books: todos los integrantes activos leen y agregan; solo el staff edita o borra.
create policy "books: lectura de integrantes activos"
  on public.books for select to authenticated
  using ((select private.is_active_member()));

create policy "books: cualquier integrante activo agrega"
  on public.books for insert to authenticated
  with check ((select private.is_active_member()) and added_by = (select auth.uid()));

create policy "books: staff edita"
  on public.books for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));

create policy "books: staff borra"
  on public.books for delete to authenticated
  using ((select private.is_staff()));

-- user_books: privada, solo el dueño activo.
create policy "user_books: lee el dueño activo"
  on public.user_books for select to authenticated
  using (user_id = (select auth.uid()) and (select private.is_active_member()));

create policy "user_books: agrega el dueño activo"
  on public.user_books for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_active_member()));

create policy "user_books: edita el dueño activo"
  on public.user_books for update to authenticated
  using (user_id = (select auth.uid()) and (select private.is_active_member()))
  with check (user_id = (select auth.uid()) and (select private.is_active_member()));

create policy "user_books: borra el dueño activo"
  on public.user_books for delete to authenticated
  using (user_id = (select auth.uid()) and (select private.is_active_member()));

-- Privilegios explícitos (principio de mínimo privilegio).
revoke all on public.books, public.user_books from anon, authenticated;
grant select, insert on public.books to authenticated;
grant update (title, authors, description, cover_url, page_count, published_year, language, isbn) on public.books to authenticated;
grant delete on public.books to authenticated;
grant select, insert, update, delete on public.user_books to authenticated;
grant select, insert, update, delete on public.books, public.user_books to service_role;

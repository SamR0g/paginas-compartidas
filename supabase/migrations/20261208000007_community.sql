-- Entrega 4: comunidad. Publicaciones y reseñas (con protección de spoilers), me gusta y comentarios.
-- Todo el club activo lee; cada quien escribe como sí mismo; borra el autor o el staff (moderación).

create type public.post_kind as enum ('post', 'review');

create table public.posts (
  id          uuid primary key default gen_random_uuid(),
  author_id   uuid not null references public.profiles (id) on delete cascade,
  book_id     uuid references public.books (id) on delete set null,
  kind        public.post_kind not null default 'post',
  body        text not null check (char_length(btrim(body)) between 1 and 2000),
  rating      smallint check (rating between 1 and 5),
  has_spoiler boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  -- Una reseña siempre habla de un libro.
  check (kind = 'post' or book_id is not null),
  check (rating is null or kind = 'review')
);
create index posts_created_idx on public.posts (created_at desc);
create index posts_book_idx on public.posts (book_id, created_at desc);
create index posts_author_idx on public.posts (author_id);

create trigger posts_touch_updated_at
  before update on public.posts
  for each row execute function private.touch_updated_at();

create table public.post_likes (
  post_id    uuid not null references public.posts (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.post_comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts (id) on delete cascade,
  author_id  uuid not null references public.profiles (id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index post_comments_post_idx on public.post_comments (post_id, created_at);

alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;

create policy "posts: lectura de integrantes activos"
  on public.posts for select to authenticated
  using ((select private.is_active_member()));
create policy "posts: publica el autor activo"
  on public.posts for insert to authenticated
  with check ((select private.is_active_member()) and author_id = (select auth.uid()));
create policy "posts: edita el autor activo"
  on public.posts for update to authenticated
  using ((select private.is_active_member()) and author_id = (select auth.uid()))
  with check ((select private.is_active_member()) and author_id = (select auth.uid()));
create policy "posts: borra el autor o el staff"
  on public.posts for delete to authenticated
  using ((select private.is_active_member()) and (author_id = (select auth.uid()) or (select private.is_staff())));

create policy "post_likes: lectura de integrantes activos"
  on public.post_likes for select to authenticated
  using ((select private.is_active_member()));
create policy "post_likes: da me gusta el activo"
  on public.post_likes for insert to authenticated
  with check ((select private.is_active_member()) and user_id = (select auth.uid()));
create policy "post_likes: quita el suyo"
  on public.post_likes for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "post_comments: lectura de integrantes activos"
  on public.post_comments for select to authenticated
  using ((select private.is_active_member()));
create policy "post_comments: comenta el activo"
  on public.post_comments for insert to authenticated
  with check ((select private.is_active_member()) and author_id = (select auth.uid()));
create policy "post_comments: borra el autor o el staff"
  on public.post_comments for delete to authenticated
  using ((select private.is_active_member()) and (author_id = (select auth.uid()) or (select private.is_staff())));

revoke all on public.posts, public.post_likes, public.post_comments from anon, authenticated;
grant select, insert, delete on public.posts to authenticated;
grant update (body, rating, has_spoiler) on public.posts to authenticated;
grant select, insert, delete on public.post_likes to authenticated;
grant select, insert, delete on public.post_comments to authenticated;
grant select, insert, update, delete on public.posts, public.post_likes, public.post_comments to service_role;

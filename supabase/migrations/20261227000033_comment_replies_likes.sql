-- Respuestas a comentarios (un nivel, como en Facebook) y "me gusta" en comentarios.

-- ---------------------------------------------------------------- respuestas
alter table public.post_comments add column parent_id uuid references public.post_comments (id) on delete cascade;
create index post_comments_parent_idx on public.post_comments (parent_id) where parent_id is not null;

-- Una respuesta a una respuesta cuelga del comentario principal; siempre del mismo post.
create or replace function private.comments_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_parent record;
begin
  if new.parent_id is not null then
    select id, post_id, parent_id into v_parent from public.post_comments where id = new.parent_id;
    if v_parent.id is null or v_parent.post_id <> new.post_id then
      raise exception 'Ese comentario no existe en esta publicación' using errcode = 'P0001';
    end if;
    new.parent_id := coalesce(v_parent.parent_id, v_parent.id);
  end if;
  return new;
end $$;
revoke all on function private.comments_before_insert() from public, anon, authenticated;
create trigger comments_before_insert before insert on public.post_comments
  for each row execute function private.comments_before_insert();

-- Avisos: al dueño del post (como siempre) y, si es respuesta, a quien escribió el comentario.
create or replace function private.on_comment_created() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_owner uuid;
  v_parent_author uuid;
begin
  select author_id into v_owner from public.posts where id = new.post_id;
  if new.parent_id is not null then
    select author_id into v_parent_author from public.post_comments where id = new.parent_id;
    if v_parent_author is not null and v_parent_author <> new.author_id then
      insert into public.notifications (user_id, actor_id, type, post_id)
      select v_parent_author, new.author_id, 'reply', new.post_id
      where exists (select 1 from public.profiles where id = v_parent_author and status = 'active');
    end if;
  end if;
  if v_owner is not null and v_owner <> new.author_id and v_owner is distinct from v_parent_author then
    insert into public.notifications (user_id, actor_id, type, post_id)
    select v_owner, new.author_id, 'comment', new.post_id
    where exists (select 1 from public.profiles where id = v_owner and status = 'active');
  end if;
  perform private.award_badges(new.author_id);
  return new;
end $$;

-- ---------------------------------------------------------------- me gusta en comentarios
create table public.post_comment_likes (
  comment_id  uuid not null references public.post_comments (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (comment_id, user_id)
);
create index post_comment_likes_user_idx on public.post_comment_likes (user_id);
alter table public.post_comment_likes enable row level security;
create policy "comment_likes: lectura de integrantes activos" on public.post_comment_likes for select to authenticated
  using ((select private.is_active_member()));
create policy "comment_likes: da me gusta el activo" on public.post_comment_likes for insert to authenticated
  with check ((select private.is_active_member()) and user_id = (select auth.uid()));
create policy "comment_likes: quita el suyo" on public.post_comment_likes for delete to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.post_comment_likes from anon, authenticated;
grant select, insert, delete on public.post_comment_likes to authenticated;
grant select, insert, update, delete on public.post_comment_likes to service_role;

create unique index notifications_comment_like_once on public.notifications (user_id, actor_id, post_id) where type = 'comment_like';

create or replace function private.on_comment_like_created() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_author uuid;
  v_post uuid;
begin
  select author_id, post_id into v_author, v_post from public.post_comments where id = new.comment_id;
  if v_author is not null and v_author <> new.user_id then
    insert into public.notifications (user_id, actor_id, type, post_id)
    select v_author, new.user_id, 'comment_like', v_post
    where exists (select 1 from public.profiles where id = v_author and status = 'active')
    on conflict do nothing;
  end if;
  return new;
end $$;
revoke all on function private.on_comment_like_created() from public, anon, authenticated;
create trigger comment_likes_notify after insert on public.post_comment_likes
  for each row execute function private.on_comment_like_created();

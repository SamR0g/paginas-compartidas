-- Entrega 5: retos, insignias y notificaciones.
-- Las notificaciones y las insignias las generan SOLO triggers de la base de datos (security definer):
-- el navegador no puede inventarlas ni suplantar a nadie.

-- ---------------------------------------------------------------------------
-- Retos
-- ---------------------------------------------------------------------------
create table public.challenges (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(btrim(title)) between 1 and 120),
  description  text check (char_length(description) <= 500),
  goal_books   integer not null check (goal_books between 1 and 100),
  starts_on    date not null,
  ends_on      date not null,
  created_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  check (ends_on >= starts_on)
);

create table public.challenge_participants (
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  joined_at    timestamptz not null default now(),
  primary key (challenge_id, user_id)
);

alter table public.challenges enable row level security;
alter table public.challenge_participants enable row level security;

create policy "challenges: lectura de integrantes activos"
  on public.challenges for select to authenticated
  using ((select private.is_active_member()));
create policy "challenges: crea el staff"
  on public.challenges for insert to authenticated
  with check ((select private.is_staff()) and created_by = (select auth.uid()));
create policy "challenges: edita el staff"
  on public.challenges for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "challenges: borra el staff"
  on public.challenges for delete to authenticated
  using ((select private.is_staff()));

-- Unirse a un reto es consentir que el club vea tu conteo de libros en ese reto.
create policy "participants: lectura de integrantes activos"
  on public.challenge_participants for select to authenticated
  using ((select private.is_active_member()));
create policy "participants: se une el activo"
  on public.challenge_participants for insert to authenticated
  with check ((select private.is_active_member()) and user_id = (select auth.uid()));
create policy "participants: sale el propio"
  on public.challenge_participants for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.challenges, public.challenge_participants from anon, authenticated;
grant select, insert, update, delete on public.challenges to authenticated;
grant select, insert, delete on public.challenge_participants to authenticated;
grant select, insert, update, delete on public.challenges, public.challenge_participants to service_role;

-- Avance de los participantes: libros terminados dentro de las fechas del reto.
create or replace function public.challenge_progress(p_challenge_id uuid)
returns table (
  user_id     uuid,
  full_name   text,
  username    text,
  avatar_path text,
  books_read  integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.full_name, p.username, p.avatar_path,
         (select count(*)::int from public.user_books ub
           where ub.user_id = p.id and ub.status = 'read'
             and ub.finished_at between c.starts_on and c.ends_on) as books_read
  from public.challenges c
  join public.challenge_participants cp on cp.challenge_id = c.id
  join public.profiles p on p.id = cp.user_id and p.status = 'active'
  where c.id = p_challenge_id
    and (select private.is_active_member())
  order by books_read desc, p.full_name
$$;
revoke all on function public.challenge_progress(uuid) from public, anon;
grant execute on function public.challenge_progress(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Insignias
-- ---------------------------------------------------------------------------
create table public.user_badges (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  badge_key  text not null check (badge_key in ('first_book', 'five_books', 'ten_books', 'first_review', 'talkative', 'streak_7')),
  earned_at  timestamptz not null default now(),
  primary key (user_id, badge_key)
);
alter table public.user_badges enable row level security;
create policy "badges: lectura de integrantes activos"
  on public.user_badges for select to authenticated
  using ((select private.is_active_member()));
revoke all on public.user_badges from anon, authenticated;
grant select on public.user_badges to authenticated;
grant select, insert, update, delete on public.user_badges to service_role;

-- ---------------------------------------------------------------------------
-- Notificaciones
-- ---------------------------------------------------------------------------
create type public.notification_type as enum ('post', 'comment', 'like', 'progress_shared', 'badge', 'challenge');

create table public.notifications (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  actor_id      uuid references public.profiles (id) on delete cascade,
  type          public.notification_type not null,
  post_id       uuid references public.posts (id) on delete cascade,
  book_id       uuid references public.books (id) on delete cascade,
  challenge_id  uuid references public.challenges (id) on delete cascade,
  badge_key     text,
  created_at    timestamptz not null default now(),
  read_at       timestamptz
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;
-- Evita repetir avisos si alguien da y quita me gusta, o activa y desactiva compartir avance.
create unique index notifications_like_once on public.notifications (user_id, actor_id, post_id) where type = 'like';
create unique index notifications_progress_once on public.notifications (user_id, actor_id, book_id) where type = 'progress_shared';
create unique index notifications_badge_once on public.notifications (user_id, badge_key) where type = 'badge';

alter table public.notifications enable row level security;
create policy "notifications: lee el dueño activo"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()) and (select private.is_active_member()));
create policy "notifications: marca el dueño"
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "notifications: borra el dueño"
  on public.notifications for delete to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.notifications from anon, authenticated;
grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant select, insert, update, delete on public.notifications to service_role;

-- Aviso a todo el club activo excepto a quien actúa.
create or replace function private.notify_club(
  p_actor uuid, p_type public.notification_type, p_post uuid, p_book uuid, p_challenge uuid
) returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, actor_id, type, post_id, book_id, challenge_id)
  select p.id, p_actor, p_type, p_post, p_book, p_challenge
  from public.profiles p
  where p.status = 'active' and p.id is distinct from p_actor
  on conflict do nothing
$$;

create or replace function private.on_post_created() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.notify_club(new.author_id, 'post', new.id, new.book_id, null);
  if new.kind = 'review' then perform private.award_badges(new.author_id); end if;
  return new;
end $$;

create or replace function private.on_comment_created() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_owner uuid;
begin
  select author_id into v_owner from public.posts where id = new.post_id;
  if v_owner is not null and v_owner <> new.author_id then
    insert into public.notifications (user_id, actor_id, type, post_id)
    select v_owner, new.author_id, 'comment', new.post_id
    where exists (select 1 from public.profiles where id = v_owner and status = 'active');
  end if;
  perform private.award_badges(new.author_id);
  return new;
end $$;

create or replace function private.on_like_created() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_owner uuid;
begin
  select author_id into v_owner from public.posts where id = new.post_id;
  if v_owner is not null and v_owner <> new.user_id then
    insert into public.notifications (user_id, actor_id, type, post_id)
    select v_owner, new.user_id, 'like', new.post_id
    where exists (select 1 from public.profiles where id = v_owner and status = 'active')
    on conflict do nothing;
  end if;
  return new;
end $$;

create or replace function private.on_user_book_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.share_progress and (tg_op = 'INSERT' or not old.share_progress) then
    perform private.notify_club(new.user_id, 'progress_shared', null, new.book_id, null);
  end if;
  if new.status = 'read' then perform private.award_badges(new.user_id); end if;
  return new;
end $$;

create or replace function private.on_progress_logged() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.award_badges(new.user_id);
  return new;
end $$;

create or replace function private.on_challenge_created() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.notify_club(new.created_by, 'challenge', null, null, new.id);
  return new;
end $$;

-- Calcula y otorga insignias; avisa solo de las nuevas.
create or replace function private.award_badges(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_read int; v_reviews int; v_comments int; v_streak int;
begin
  select count(*) into v_read from public.user_books where user_id = p_user and status = 'read';
  select count(*) into v_reviews from public.posts where author_id = p_user and kind = 'review';
  select count(*) into v_comments from public.post_comments where author_id = p_user;
  select coalesce(max(c), 0) into v_streak from (
    select count(*) c from (
      select day, day - (row_number() over (order by day))::int as grp
      from (select distinct (logged_at at time zone 'America/Mexico_City')::date as day
            from public.progress_logs where user_id = p_user) d
    ) g group by grp
  ) s;

  with wanted(badge_key, ok) as (values
      ('first_book',   v_read >= 1),
      ('five_books',   v_read >= 5),
      ('ten_books',    v_read >= 10),
      ('first_review', v_reviews >= 1),
      ('talkative',    v_comments >= 10),
      ('streak_7',     v_streak >= 7)
    ),
    ins as (
      insert into public.user_badges (user_id, badge_key)
      select p_user, badge_key from wanted where ok
      on conflict do nothing
      returning badge_key
    )
  insert into public.notifications (user_id, type, badge_key)
  select p_user, 'badge', badge_key from ins
  on conflict do nothing;
end $$;

create trigger posts_notify after insert on public.posts
  for each row execute function private.on_post_created();
create trigger comments_notify after insert on public.post_comments
  for each row execute function private.on_comment_created();
create trigger likes_notify after insert on public.post_likes
  for each row execute function private.on_like_created();
create trigger user_books_notify after insert or update on public.user_books
  for each row execute function private.on_user_book_changed();
create trigger progress_logs_badges after insert on public.progress_logs
  for each row execute function private.on_progress_logged();
create trigger challenges_notify after insert on public.challenges
  for each row execute function private.on_challenge_created();

-- Las funciones privadas no se exponen por la API.
revoke all on function private.notify_club(uuid, public.notification_type, uuid, uuid, uuid) from public, anon, authenticated;
revoke all on function private.award_badges(uuid) from public, anon, authenticated;

-- Insignias que ya corresponden a la actividad existente (sin avisar de ellas como novedad del día).
do $$
declare r record;
begin
  for r in select id from public.profiles loop
    perform private.award_badges(r.id);
  end loop;
end $$;

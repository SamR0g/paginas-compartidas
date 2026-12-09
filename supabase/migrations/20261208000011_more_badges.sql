-- Más insignias (desbloqueo automático por triggers) y rarezas definidas en la app.

alter table public.user_badges drop constraint if exists user_badges_badge_key_check;
alter table public.user_badges add constraint user_badges_badge_key_check check (badge_key in (
  'first_book', 'five_books', 'ten_books', 'twentyfive_books',
  'first_post', 'first_review', 'critic', 'talkative', 'popular',
  'streak_3', 'streak_7', 'streak_30',
  'marathoner', 'pages_1000',
  'voter', 'challenger', 'challenge_done', 'club_spirit', 'open_reader'
));

create or replace function private.award_badges(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_read int; v_pages int; v_big int; v_posts int; v_reviews int; v_comments int; v_likes int; v_streak int;
  v_votes int; v_joined int; v_done int; v_meetings int; v_shared int;
begin
  select count(*), coalesce(sum(b.page_count), 0), count(*) filter (where b.page_count > 500)
    into v_read, v_pages, v_big
  from public.user_books ub join public.books b on b.id = ub.book_id
  where ub.user_id = p_user and ub.status = 'read';

  select count(*), count(*) filter (where kind = 'review') into v_posts, v_reviews from public.posts where author_id = p_user;
  select count(*) into v_comments from public.post_comments where author_id = p_user;
  select count(*) into v_likes from public.post_likes l join public.posts p on p.id = l.post_id
    where p.author_id = p_user and l.user_id <> p_user;
  select count(*) into v_votes from public.poll_votes where user_id = p_user;
  select count(*) into v_joined from public.challenge_participants where user_id = p_user;
  select count(*) into v_shared from public.user_books where user_id = p_user and share_progress;
  select count(*) into v_meetings from public.meeting_attendees a join public.meetings m on m.id = a.meeting_id
    where a.user_id = p_user and a.status = 'going' and m.cancelled_at is null and m.starts_at < now();

  select count(*) into v_done from public.challenge_participants cp
  join public.challenges c on c.id = cp.challenge_id
  where cp.user_id = p_user and (
    select count(*) from public.user_books ub
    where ub.user_id = p_user and ub.status = 'read' and ub.finished_at between c.starts_on and c.ends_on
  ) >= c.goal_books;

  select coalesce(max(c), 0) into v_streak from (
    select count(*) c from (
      select day, day - (row_number() over (order by day))::int as grp
      from (select distinct (logged_at at time zone 'America/Mexico_City')::date as day
            from public.progress_logs where user_id = p_user) d
    ) g group by grp
  ) s;

  with wanted(badge_key, ok) as (values
      ('first_book',       v_read >= 1),
      ('five_books',       v_read >= 5),
      ('ten_books',        v_read >= 10),
      ('twentyfive_books', v_read >= 25),
      ('first_post',       v_posts >= 1),
      ('first_review',     v_reviews >= 1),
      ('critic',           v_reviews >= 5),
      ('talkative',        v_comments >= 10),
      ('popular',          v_likes >= 10),
      ('streak_3',         v_streak >= 3),
      ('streak_7',         v_streak >= 7),
      ('streak_30',        v_streak >= 30),
      ('marathoner',       v_big >= 1),
      ('pages_1000',       v_pages >= 1000),
      ('voter',            v_votes >= 1),
      ('challenger',       v_joined >= 1),
      ('challenge_done',   v_done >= 1),
      ('club_spirit',      v_meetings >= 5),
      ('open_reader',      v_shared >= 1)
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
revoke all on function private.award_badges(uuid) from public, anon, authenticated;

-- Disparadores: cualquier publicación, me gusta recibido, voto, reto, asistencia o avance compartido.
create or replace function private.on_post_created() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.notify_club(new.author_id, 'post', new.id, new.book_id, null);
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
    perform private.award_badges(v_owner);
  end if;
  return new;
end $$;

create or replace function private.on_user_book_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.share_progress and (tg_op = 'INSERT' or not old.share_progress) then
    perform private.notify_club(new.user_id, 'progress_shared', null, new.book_id, null);
  end if;
  if new.status = 'read' or new.share_progress then perform private.award_badges(new.user_id); end if;
  return new;
end $$;

create or replace function private.on_activity_badge() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.award_badges(new.user_id);
  return new;
end $$;

create trigger poll_votes_badges after insert on public.poll_votes
  for each row execute function private.on_activity_badge();
create trigger challenge_participants_badges after insert on public.challenge_participants
  for each row execute function private.on_activity_badge();
create trigger meeting_attendees_badges after insert or update on public.meeting_attendees
  for each row execute function private.on_activity_badge();

-- Otorga lo que ya corresponde por la actividad existente.
do $$
declare r record;
begin
  for r in select id from public.profiles loop
    perform private.award_badges(r.id);
  end loop;
end $$;

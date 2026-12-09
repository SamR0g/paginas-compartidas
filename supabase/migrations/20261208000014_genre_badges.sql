-- Insignias por género (explorador, devoto, clásicos). Se otorgan al terminar un libro o al asignar su género.
alter table public.user_badges drop constraint if exists user_badges_badge_key_check;
alter table public.user_badges add constraint user_badges_badge_key_check check (badge_key in (
  'first_book', 'five_books', 'ten_books', 'twentyfive_books',
  'first_post', 'first_review', 'critic', 'talkative', 'popular',
  'streak_3', 'streak_7', 'streak_30',
  'marathoner', 'pages_1000',
  'voter', 'challenger', 'challenge_done', 'club_spirit', 'open_reader',
  'genre_explorer', 'genre_devotee', 'classic_reader'
));

create or replace function private.award_genre_badges(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_distinct int; v_top int; v_classic int;
begin
  select count(distinct b.genre), coalesce(max(c), 0), count(*) filter (where lower(b.genre) in ('clásico', 'clasico'))
    into v_distinct, v_top, v_classic
  from public.user_books ub
  join public.books b on b.id = ub.book_id
  left join lateral (
    select count(*) c from public.user_books u2 join public.books b2 on b2.id = u2.book_id
    where u2.user_id = p_user and u2.status = 'read' and b2.genre = b.genre
  ) t on true
  where ub.user_id = p_user and ub.status = 'read' and b.genre is not null;

  with wanted(badge_key, ok) as (values
      ('genre_explorer', v_distinct >= 3),
      ('genre_devotee',  v_top >= 3),
      ('classic_reader', v_classic >= 1)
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
revoke all on function private.award_genre_badges(uuid) from public, anon, authenticated;

create or replace function private.on_user_book_genre() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'read' then perform private.award_genre_badges(new.user_id); end if;
  return new;
end $$;
create trigger user_books_genre_badges after insert or update of status on public.user_books
  for each row execute function private.on_user_book_genre();

create or replace function private.on_book_genre_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  if new.genre is distinct from old.genre then
    for r in select user_id from public.user_books where book_id = new.id and status = 'read' loop
      perform private.award_genre_badges(r.user_id);
    end loop;
  end if;
  return new;
end $$;
create trigger books_genre_badges after update of genre on public.books
  for each row execute function private.on_book_genre_changed();

do $$ declare r record; begin
  for r in select id from public.profiles loop perform private.award_genre_badges(r.id); end loop;
end $$;

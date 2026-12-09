-- Estadísticas del club y "Nuestro año entre páginas".
-- Los estantes (user_books) son privados: aquí solo salen AGREGADOS del club (conteos y promedios),
-- nunca "quién leyó qué". El ranking de integrantes usa únicamente actividad pública
-- (publicaciones, comentarios y asistencia a reuniones).

-- Género opcional por libro (lo edita quien agregó el libro o el staff).
alter table public.books add column genre text check (char_length(btrim(genre)) between 1 and 40);
grant update (genre) on public.books to authenticated;

create or replace function public.club_stats(p_year integer)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with fin as (
    select ub.user_id, ub.book_id, ub.rating,
           coalesce(ub.finished_at, (ub.updated_at at time zone 'America/Mexico_City')::date) as d,
           b.title, b.authors, b.cover_url, b.page_count, b.genre
    from public.user_books ub
    join public.books b on b.id = ub.book_id
    join public.profiles p on p.id = ub.user_id and p.status = 'active'
    where ub.status = 'read'
      and extract(year from coalesce(ub.finished_at, (ub.updated_at at time zone 'America/Mexico_City')::date)) = p_year
  ),
  per_book as (
    select book_id, title, authors, cover_url, page_count, genre,
           count(*) as readers, round(avg(rating)::numeric, 2) as avg_rating, count(rating) as ratings
    from fin group by book_id, title, authors, cover_url, page_count, genre
  ),
  act as (
    select p.id, p.full_name, p.username, p.avatar_path,
      (select count(*) from public.posts x where x.author_id = p.id and extract(year from x.created_at at time zone 'America/Mexico_City') = p_year)
      + (select count(*) from public.post_comments c where c.author_id = p.id and extract(year from c.created_at at time zone 'America/Mexico_City') = p_year)
      + (select count(*) from public.meeting_attendees a join public.meetings m on m.id = a.meeting_id
         where a.user_id = p.id and a.status = 'going' and extract(year from m.starts_at at time zone 'America/Mexico_City') = p_year) as points
    from public.profiles p where p.status = 'active'
  )
  select case when not (select private.is_active_member()) then null else jsonb_build_object(
    'year', p_year,
    'members', (select count(*) from public.profiles where status = 'active'),
    'books_finished', (select count(*) from fin),
    'distinct_books', (select count(*) from per_book),
    'readers', (select count(distinct user_id) from fin),
    'pages', (select coalesce(sum(page_count), 0) from fin),
    'avg_rating', (select round(avg(rating)::numeric, 2) from fin),
    'top_books', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (
        select book_id, title, authors, cover_url, readers, avg_rating from per_book order by readers desc, title limit 5) t),
    'best_rated', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (
        select book_id, title, authors, cover_url, readers, avg_rating, ratings from per_book where ratings >= 1
        order by avg_rating desc, ratings desc, title limit 5) t),
    'longest_book', (select to_jsonb(t) from (
        select book_id, title, authors, cover_url, page_count from per_book where page_count is not null order by page_count desc limit 1) t),
    'genres', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (
        select coalesce(genre, 'Sin género') as name, count(*) as count from fin group by 1 order by 2 desc, 1 limit 8) t),
    'authors', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (
        select a as name, count(*) as count from fin, unnest(authors) a group by a order by 2 desc, 1 limit 5) t),
    'monthly', (select jsonb_agg(jsonb_build_object('month', m,
        'books', (select count(*) from fin where extract(month from d) = m),
        'pages', (select coalesce(sum(page_count), 0) from fin where extract(month from d) = m))
        order by m) from generate_series(1, 12) m),
    'top_members', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from (
        select id, full_name, username, avatar_path, points from act where points > 0 order by points desc, full_name limit 5) t),
    'posts', (select count(*) from public.posts where extract(year from created_at at time zone 'America/Mexico_City') = p_year),
    'reviews', (select count(*) from public.posts where kind = 'review' and extract(year from created_at at time zone 'America/Mexico_City') = p_year),
    'comments', (select count(*) from public.post_comments where extract(year from created_at at time zone 'America/Mexico_City') = p_year),
    'meetings', (select coalesce(jsonb_agg(to_jsonb(t) order by t.starts_at), '[]') from (
        select m.id, m.title, m.starts_at,
               (select count(*) from public.meeting_attendees a where a.meeting_id = m.id and a.status = 'going') as going
        from public.meetings m where extract(year from m.starts_at at time zone 'America/Mexico_City') = p_year) t),
    'challenges', (select coalesce(jsonb_agg(to_jsonb(t) order by t.starts_on), '[]') from (
        select c.id, c.title, c.goal_books, c.starts_on, c.ends_on,
               (select count(*) from public.challenge_participants cp where cp.challenge_id = c.id) as participants
        from public.challenges c where extract(year from c.starts_on) = p_year) t)
  ) end
$$;

revoke all on function public.club_stats(integer) from public, anon;
grant execute on function public.club_stats(integer) to authenticated;

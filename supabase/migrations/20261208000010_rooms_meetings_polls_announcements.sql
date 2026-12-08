-- Salas de lectura con protección de spoilers, anuncios, reuniones y votaciones.

-- ---------------------------------------------------------------------------
-- Salas de lectura: categoría del tema y página hasta donde llega el contenido.
-- ---------------------------------------------------------------------------
create type public.post_category as enum ('general', 'characters', 'themes', 'reflections', 'questions', 'quotes');

alter table public.posts
  add column category     public.post_category not null default 'general',
  add column spoiler_page integer check (spoiler_page between 1 and 20000);

grant update (category, spoiler_page) on public.posts to authenticated;

-- ---------------------------------------------------------------------------
-- Anuncios del administrador
-- ---------------------------------------------------------------------------
create table public.announcements (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(btrim(title)) between 1 and 120),
  body        text check (char_length(body) <= 1000),
  pinned      boolean not null default false,
  created_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index announcements_created_idx on public.announcements (pinned desc, created_at desc);

-- ---------------------------------------------------------------------------
-- Reuniones y asistencia
-- ---------------------------------------------------------------------------
create table public.meetings (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (char_length(btrim(title)) between 1 and 120),
  description   text check (char_length(description) <= 1000),
  starts_at     timestamptz not null,
  location      text check (char_length(location) <= 200),
  book_id       uuid references public.books (id) on delete set null,
  cancelled_at  timestamptz,
  created_by    uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now()
);
create index meetings_starts_idx on public.meetings (starts_at desc);

create type public.attendance_status as enum ('going', 'not_going');

create table public.meeting_attendees (
  meeting_id  uuid not null references public.meetings (id) on delete cascade,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  status      public.attendance_status not null default 'going',
  updated_at  timestamptz not null default now(),
  primary key (meeting_id, user_id)
);

-- ---------------------------------------------------------------------------
-- Votaciones: un voto por integrante (llave primaria), solo mientras estén abiertas.
-- ---------------------------------------------------------------------------
create table public.polls (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(btrim(title)) between 1 and 120),
  description  text check (char_length(description) <= 500),
  starts_at    timestamptz not null default now(),
  closes_at    timestamptz not null,
  created_by   uuid references public.profiles (id) on delete set null,
  created_at   timestamptz not null default now(),
  check (closes_at > starts_at)
);

create table public.poll_options (
  id        uuid primary key default gen_random_uuid(),
  poll_id   uuid not null references public.polls (id) on delete cascade,
  label     text not null check (char_length(btrim(label)) between 1 and 150),
  book_id   uuid references public.books (id) on delete set null,
  position  smallint not null default 0
);
create index poll_options_poll_idx on public.poll_options (poll_id, position);

create table public.poll_votes (
  poll_id    uuid not null references public.polls (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  option_id  uuid not null references public.poll_options (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (poll_id, user_id)
);

alter table public.announcements enable row level security;
alter table public.meetings enable row level security;
alter table public.meeting_attendees enable row level security;
alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.poll_votes enable row level security;

-- Lectura para integrantes activos; escritura del staff.
create policy "announcements: lectura" on public.announcements for select to authenticated using ((select private.is_active_member()));
create policy "announcements: crea el staff" on public.announcements for insert to authenticated
  with check ((select private.is_staff()) and created_by = (select auth.uid()));
create policy "announcements: edita el staff" on public.announcements for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "announcements: borra el staff" on public.announcements for delete to authenticated using ((select private.is_staff()));

create policy "meetings: lectura" on public.meetings for select to authenticated using ((select private.is_active_member()));
create policy "meetings: crea el staff" on public.meetings for insert to authenticated
  with check ((select private.is_staff()) and created_by = (select auth.uid()));
create policy "meetings: edita el staff" on public.meetings for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "meetings: borra el staff" on public.meetings for delete to authenticated using ((select private.is_staff()));

create policy "attendees: lectura" on public.meeting_attendees for select to authenticated using ((select private.is_active_member()));
create policy "attendees: confirma el propio" on public.meeting_attendees for insert to authenticated
  with check ((select private.is_active_member()) and user_id = (select auth.uid()));
create policy "attendees: cambia el propio" on public.meeting_attendees for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "attendees: quita el propio" on public.meeting_attendees for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "polls: lectura" on public.polls for select to authenticated using ((select private.is_active_member()));
create policy "polls: crea el staff" on public.polls for insert to authenticated
  with check ((select private.is_staff()) and created_by = (select auth.uid()));
create policy "polls: edita el staff" on public.polls for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
create policy "polls: borra el staff" on public.polls for delete to authenticated using ((select private.is_staff()));

create policy "poll_options: lectura" on public.poll_options for select to authenticated using ((select private.is_active_member()));
create policy "poll_options: crea el staff" on public.poll_options for insert to authenticated with check ((select private.is_staff()));
create policy "poll_options: borra el staff" on public.poll_options for delete to authenticated using ((select private.is_staff()));

-- Voto secreto: cada quien solo ve el suyo; los totales salen por poll_results().
create policy "poll_votes: ve el propio" on public.poll_votes for select to authenticated
  using (user_id = (select auth.uid()));
create policy "poll_votes: vota mientras está abierta" on public.poll_votes for insert to authenticated
  with check (
    (select private.is_active_member())
    and user_id = (select auth.uid())
    and exists (
      select 1 from public.poll_options o join public.polls p on p.id = o.poll_id
      where o.id = option_id and o.poll_id = poll_votes.poll_id and p.starts_at <= now() and p.closes_at > now()
    )
  );
create policy "poll_votes: cambia o retira mientras está abierta" on public.poll_votes for delete to authenticated
  using (
    user_id = (select auth.uid())
    and exists (select 1 from public.polls p where p.id = poll_votes.poll_id and p.closes_at > now())
  );

revoke all on public.announcements, public.meetings, public.meeting_attendees, public.polls, public.poll_options, public.poll_votes from anon, authenticated;
grant select, insert, update, delete on public.announcements, public.meetings, public.polls to authenticated;
grant select, insert, update, delete on public.meeting_attendees to authenticated;
grant select, insert, delete on public.poll_options to authenticated;
grant select, insert, delete on public.poll_votes to authenticated;
grant select, insert, update, delete on public.announcements, public.meetings, public.meeting_attendees, public.polls, public.poll_options, public.poll_votes to service_role;

create or replace function public.poll_results(p_poll_id uuid)
returns table (option_id uuid, votes integer)
language sql stable security definer set search_path = ''
as $$
  select o.id, (select count(*)::int from public.poll_votes v where v.option_id = o.id)
  from public.poll_options o
  where o.poll_id = p_poll_id and (select private.is_active_member())
$$;
revoke all on function public.poll_results(uuid) from public, anon;
grant execute on function public.poll_results(uuid) to authenticated;

-- Libros que el club está leyendo ahora (solo cuenta a quien comparte su avance).
create or replace function public.club_reading_now()
returns table (book_id uuid, title text, cover_url text, readers integer)
language sql stable security definer set search_path = ''
as $$
  select b.id, b.title, b.cover_url, count(*)::int as readers
  from public.user_books ub
  join public.books b on b.id = ub.book_id
  join public.profiles p on p.id = ub.user_id and p.status = 'active'
  where ub.status = 'reading' and ub.share_progress and (select private.is_active_member())
  group by b.id, b.title, b.cover_url
  order by readers desc, b.title
  limit 6
$$;
revoke all on function public.club_reading_now() from public, anon;
grant execute on function public.club_reading_now() to authenticated;

-- ---------------------------------------------------------------------------
-- Notificaciones de anuncios, reuniones y votaciones
-- ---------------------------------------------------------------------------
alter table public.notifications
  add column meeting_id      uuid references public.meetings (id) on delete cascade,
  add column poll_id         uuid references public.polls (id) on delete cascade,
  add column announcement_id uuid references public.announcements (id) on delete cascade;

create or replace function private.notify_activity(
  p_actor uuid, p_type public.notification_type, p_meeting uuid, p_poll uuid, p_announcement uuid
) returns void
language sql security definer set search_path = ''
as $$
  insert into public.notifications (user_id, actor_id, type, meeting_id, poll_id, announcement_id)
  select p.id, p_actor, p_type, p_meeting, p_poll, p_announcement
  from public.profiles p
  where p.status = 'active' and p.id is distinct from p_actor
$$;

create or replace function private.on_announcement_created() returns trigger
language plpgsql security definer set search_path = '' as $$
begin perform private.notify_activity(new.created_by, 'announcement', null, null, new.id); return new; end $$;
create or replace function private.on_meeting_created() returns trigger
language plpgsql security definer set search_path = '' as $$
begin perform private.notify_activity(new.created_by, 'meeting', new.id, null, null); return new; end $$;
create or replace function private.on_poll_created() returns trigger
language plpgsql security definer set search_path = '' as $$
begin perform private.notify_activity(new.created_by, 'poll', null, new.id, null); return new; end $$;

create trigger announcements_notify after insert on public.announcements for each row execute function private.on_announcement_created();
create trigger meetings_notify after insert on public.meetings for each row execute function private.on_meeting_created();
create trigger polls_notify after insert on public.polls for each row execute function private.on_poll_created();

revoke all on function private.notify_activity(uuid, public.notification_type, uuid, uuid, uuid) from public, anon, authenticated;

-- Temporada navideña: cada integrante tiene una chimenea; el club le deja cartas selladas
-- que se abren el 31 de diciembre (hora de Guadalajara). Hasta esa fecha el contenido y quién
-- la mandó no salen de la base de datos, ni para quien la recibe.

-- ---------------------------------------------------------------------------
-- Fechas de la temporada
-- ---------------------------------------------------------------------------
-- La temporada de diciembre de un año abarca hasta el 6 de enero siguiente.
create or replace function private.letters_season_year(p_at timestamptz)
returns integer
language sql stable set search_path = '' as $$
  select extract(year from (p_at at time zone 'America/Mexico_City'))::int
       - case when extract(month from (p_at at time zone 'America/Mexico_City')) = 1 then 1 else 0 end
$$;

create or replace function private.letters_open_at(p_season integer)
returns timestamptz
language sql stable set search_path = '' as $$
  select make_timestamptz(p_season, 12, 31, 0, 0, 0, 'America/Mexico_City')
$$;

-- Se puede escribir del 1 de diciembre al 6 de enero.
create or replace function private.letters_season_open(p_at timestamptz)
returns boolean
language sql stable set search_path = '' as $$
  select case extract(month from (p_at at time zone 'America/Mexico_City'))
           when 12 then true
           when 1 then extract(day from (p_at at time zone 'America/Mexico_City')) <= 6
           else false
         end
$$;

-- ---------------------------------------------------------------------------
-- Chimenea de cada integrante (por ahora solo el color de los calcetines)
-- ---------------------------------------------------------------------------
create table public.fireplaces (
  user_id         uuid primary key references public.profiles (id) on delete cascade,
  stocking_color  text not null default 'red'
                  check (stocking_color in ('orange', 'red', 'mustard', 'teal', 'cobalt', 'purple', 'pink', 'ivory')),
  updated_at      timestamptz not null default now()
);
alter table public.fireplaces enable row level security;
create policy "fireplaces: lectura de integrantes activos" on public.fireplaces for select to authenticated
  using ((select private.is_active_member()));
create policy "fireplaces: crea la dueña" on public.fireplaces for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_active_member()));
create policy "fireplaces: edita la dueña" on public.fireplaces for update to authenticated
  using (user_id = (select auth.uid()) and (select private.is_active_member()))
  with check (user_id = (select auth.uid()));
revoke all on public.fireplaces from anon, authenticated;
grant select, insert, update on public.fireplaces to authenticated;
grant select, insert, update, delete on public.fireplaces to service_role;
create trigger fireplaces_touch_updated_at before update on public.fireplaces
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Cartas
-- ---------------------------------------------------------------------------
create table public.letters (
  id            uuid primary key default gen_random_uuid(),
  sender_id     uuid not null references public.profiles (id) on delete cascade,
  recipient_id  uuid not null references public.profiles (id) on delete cascade,
  season_year   integer not null,
  open_at       timestamptz not null,
  -- Sobre
  shape         text not null default 'classic' check (shape in ('classic', 'square', 'long', 'postcard')),
  paper         text not null default 'cotton' check (paper in ('cotton', 'linen', 'pearl', 'kraft', 'airmail')),
  color         text not null default 'cream' check (color in ('cream', 'rose', 'peach', 'butter', 'sage', 'mint', 'sky', 'cobalt', 'lavender', 'plum', 'berry', 'navy')),
  seal          text not null default 'wax' check (seal in ('wax', 'ribbon', 'stamp', 'star')),
  -- Carta
  signed_as     text not null check (char_length(btrim(signed_as)) between 1 and 40),
  body          text not null check (char_length(btrim(body)) between 1 and 600),
  photo_path    text,
  audio_path    text,
  song_title    text check (char_length(song_title) <= 120),
  song_artist   text check (char_length(song_artist) <= 120),
  created_at    timestamptz not null default now(),
  check (sender_id <> recipient_id),
  -- Una canción o una nota de voz, no las dos.
  check (audio_path is null or song_title is null),
  check (song_artist is null or song_title is not null)
);
create index letters_recipient_idx on public.letters (recipient_id, season_year);
create index letters_sender_idx on public.letters (sender_id, season_year);

-- Fechas y temporada las pone la base de datos, no el navegador.
create or replace function private.letters_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not private.letters_season_open(now()) then
    raise exception 'La temporada de cartas está cerrada' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.profiles p where p.id = new.recipient_id and p.status = 'active') then
    raise exception 'Esa persona no está activa en el club' using errcode = 'P0001';
  end if;
  new.created_at := now();
  new.season_year := private.letters_season_year(now());
  -- Lo que se escribe después del 31 se abre al momento.
  new.open_at := greatest(now(), private.letters_open_at(new.season_year));
  return new;
end $$;
create trigger letters_before_insert before insert on public.letters
  for each row execute function private.letters_before_insert();

-- Aviso a quien la recibe, sin decir quién la mandó.
create or replace function private.on_letter_created() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (user_id, actor_id, type) values (new.recipient_id, null, 'letter');
  return new;
end $$;
create trigger letters_notify after insert on public.letters
  for each row execute function private.on_letter_created();

alter table public.letters enable row level security;
-- Quien escribe ve lo que mandó. Quien recibe lee solo por letters_inbox().
create policy "letters: lee quien la mandó" on public.letters for select to authenticated
  using (sender_id = (select auth.uid()) and (select private.is_active_member()));
create policy "letters: manda un integrante activo" on public.letters for insert to authenticated
  with check (sender_id = (select auth.uid()) and (select private.is_active_member()));
-- Quien la mandó puede retirarla mientras siga sellada; quien la recibe, una vez abierta.
create policy "letters: borra el remitente antes de abrirse o el destinatario después" on public.letters for delete to authenticated
  using ((sender_id = (select auth.uid()) and open_at > now())
      or (recipient_id = (select auth.uid()) and open_at <= now()));
revoke all on public.letters from anon, authenticated;
grant select, delete on public.letters to authenticated;
grant insert (recipient_id, shape, paper, color, seal, signed_as, body, photo_path, audio_path, song_title, song_artist, sender_id)
  on public.letters to authenticated;
grant select, insert, update, delete on public.letters to service_role;

-- Bandeja de la chimenea: los sobres se ven siempre; el contenido y el remitente, solo al abrirse.
create or replace function public.letters_inbox()
returns table (
  id uuid, season_year integer, open_at timestamptz, opened boolean, created_at timestamptz,
  shape text, paper text, color text, seal text,
  sender_id uuid, sender_name text, sender_username text, signed_as text, body text,
  photo_path text, audio_path text, song_title text, song_artist text
)
language sql stable security definer set search_path = '' as $$
  select l.id, l.season_year, l.open_at, (l.open_at <= now()), l.created_at,
         l.shape, l.paper, l.color, l.seal,
         case when l.open_at <= now() then l.sender_id end,
         case when l.open_at <= now() then p.full_name end,
         case when l.open_at <= now() then p.username end,
         case when l.open_at <= now() then l.signed_as end,
         case when l.open_at <= now() then l.body end,
         case when l.open_at <= now() then l.photo_path end,
         case when l.open_at <= now() then l.audio_path end,
         case when l.open_at <= now() then l.song_title end,
         case when l.open_at <= now() then l.song_artist end
  from public.letters l
  join public.profiles p on p.id = l.sender_id
  where l.recipient_id = (select auth.uid())
    and (select private.is_active_member())
  order by l.created_at
$$;
revoke all on function public.letters_inbox() from public, anon;
grant execute on function public.letters_inbox() to authenticated;

-- ---------------------------------------------------------------------------
-- Adjuntos (foto y nota de voz): bucket privado, ruta <remitente>/<uuid>.<ext>
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('letters', 'letters', false, 3145728,
        array['image/webp', 'image/jpeg', 'image/png', 'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/aac'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Leer: quien la mandó, o quien la recibe una vez abierta.
create or replace function private.can_read_letter_file(p_name text)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.letters l
    where (l.photo_path = p_name or l.audio_path = p_name)
      and (l.sender_id = (select auth.uid()) or (l.recipient_id = (select auth.uid()) and l.open_at <= now()))
  ) and private.is_active_member()
$$;
-- Borrar: además de la carpeta propia, quien recibió una carta ya abierta (para "Borrar esta carta").
create or replace function private.can_delete_letter_file(p_name text)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.letters l
    where (l.photo_path = p_name or l.audio_path = p_name)
      and l.recipient_id = (select auth.uid()) and l.open_at <= now()
  )
$$;
revoke all on function private.can_read_letter_file(text), private.can_delete_letter_file(text),
  private.letters_season_year(timestamptz), private.letters_open_at(integer), private.letters_season_open(timestamptz),
  private.letters_before_insert(), private.on_letter_created() from public, anon, authenticated;
grant execute on function private.can_read_letter_file(text), private.can_delete_letter_file(text) to authenticated;

create policy "letters: leer adjuntos permitidos" on storage.objects for select to authenticated
  using (bucket_id = 'letters' and private.can_read_letter_file(name));
create policy "letters: subir en tu carpeta" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'letters'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_member())
  );
create policy "letters: borrar adjuntos" on storage.objects for delete to authenticated
  using (bucket_id = 'letters'
         and ((storage.foldername(name))[1] = (select auth.uid())::text or private.can_delete_letter_file(name)));

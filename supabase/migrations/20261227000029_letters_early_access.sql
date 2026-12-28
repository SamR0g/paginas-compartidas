-- Prueba: algunas personas (por ahora solo el admin Samuel Rodriguez) pueden abrir sus cartas antes
-- del 31 de diciembre. Para todos los demás nada cambia. Para quitar la prueba:
--   delete from private.letters_early_access;
create table if not exists private.letters_early_access (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  note text,
  created_at timestamptz not null default now()
);
revoke all on private.letters_early_access from public, anon, authenticated;

insert into private.letters_early_access (user_id, note)
select id, 'Prueba de apertura (admin)' from public.profiles where username = 'samr0g'
on conflict do nothing;

-- ¿Esta carta ya se puede abrir para quien la recibe?
create or replace function private.letter_is_open(p_open_at timestamptz, p_recipient uuid)
returns boolean
language sql stable security definer set search_path = '' as $$
  select p_open_at <= now()
      or exists (select 1 from private.letters_early_access e where e.user_id = p_recipient)
$$;
revoke all on function private.letter_is_open(timestamptz, uuid) from public, anon;
grant execute on function private.letter_is_open(timestamptz, uuid) to authenticated;

create or replace function public.letters_inbox()
returns table (
  id uuid, season_year integer, open_at timestamptz, opened boolean, created_at timestamptz,
  shape text, paper text, color text, seal text,
  sender_id uuid, sender_name text, sender_username text, signed_as text, body text,
  photo_path text, audio_path text, song_title text, song_artist text
)
language sql stable security definer set search_path = '' as $$
  select l.id, l.season_year, l.open_at, o.is_open, l.created_at,
         l.shape, l.paper, l.color, l.seal,
         case when o.is_open then l.sender_id end,
         case when o.is_open then p.full_name end,
         case when o.is_open then p.username end,
         case when o.is_open then l.signed_as end,
         case when o.is_open then l.body end,
         case when o.is_open then l.photo_path end,
         case when o.is_open then l.audio_path end,
         case when o.is_open then l.song_title end,
         case when o.is_open then l.song_artist end
  from public.letters l
  join public.profiles p on p.id = l.sender_id
  cross join lateral (select private.letter_is_open(l.open_at, l.recipient_id) as is_open) o
  where l.recipient_id = (select auth.uid())
    and (select private.is_active_member())
  order by l.created_at
$$;

create or replace function private.can_read_letter_file(p_name text)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.letters l
    where (l.photo_path = p_name or l.audio_path = p_name)
      and (l.sender_id = (select auth.uid())
           or (l.recipient_id = (select auth.uid()) and private.letter_is_open(l.open_at, l.recipient_id)))
  ) and private.is_active_member()
$$;

create or replace function private.can_delete_letter_file(p_name text)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.letters l
    where (l.photo_path = p_name or l.audio_path = p_name)
      and l.recipient_id = (select auth.uid()) and private.letter_is_open(l.open_at, l.recipient_id)
  )
$$;

drop policy if exists "letters: borra el remitente antes de abrirse o el destinatario después" on public.letters;
create policy "letters: borra el remitente antes de abrirse o el destinatario después" on public.letters for delete to authenticated
  using ((sender_id = (select auth.uid()) and not private.letter_is_open(open_at, recipient_id))
      or (recipient_id = (select auth.uid()) and private.letter_is_open(open_at, recipient_id)));

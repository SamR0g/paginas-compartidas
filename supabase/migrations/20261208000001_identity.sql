-- ============================================================================
-- Páginas Compartidas · Migración 1 · Identidad, roles e invitaciones
-- ----------------------------------------------------------------------------
-- Crea: tipos, funciones auxiliares de permisos (esquema private), profiles,
-- invitations, políticas RLS y el bucket privado de avatares.
--
-- Principios:
--   * RLS activa en todas las tablas; sin sesión no se lee nada.
--   * Los permisos se conceden por columna: role y status NUNCA son editables
--     desde el cliente. Solo las Edge Functions (service role) los cambian.
--   * Las invitaciones se crean y se consumen únicamente desde Edge Functions.
-- ============================================================================

create schema if not exists private;

create type public.user_role as enum ('admin', 'moderator', 'member');
create type public.member_status as enum ('active', 'disabled');

-- ---------------------------------------------------------------------------
-- Utilidad: updated_at automático
-- ---------------------------------------------------------------------------
create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id                   uuid primary key references auth.users (id) on delete cascade,
  username             text,
  full_name            text not null,
  bio                  text,
  avatar_path          text,
  favorite_author      text,
  favorite_book_title  text,
  role                 public.user_role not null default 'member',
  status               public.member_status not null default 'active',
  joined_at            timestamptz not null default now(),
  onboarded_at         timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),

  constraint profiles_username_format check (username is null or username ~ '^[a-z0-9_]{3,24}$'),
  constraint profiles_full_name_len   check (char_length(btrim(full_name)) between 1 and 80),
  constraint profiles_bio_len         check (bio is null or char_length(bio) <= 500),
  constraint profiles_fav_author_len  check (favorite_author is null or char_length(favorite_author) <= 120),
  constraint profiles_fav_book_len    check (favorite_book_title is null or char_length(favorite_book_title) <= 160),
  -- No se puede terminar el onboarding sin nombre de usuario.
  constraint profiles_onboarded_needs_username check (onboarded_at is null or username is not null)
);

create unique index profiles_username_key on public.profiles (username) where username is not null;
create index profiles_role_idx on public.profiles (role);

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Funciones auxiliares de permisos (security definer para evitar recursión de RLS)
-- ---------------------------------------------------------------------------
create or replace function private.is_active_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.status = 'active'
  );
$$;

create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.status = 'active' and p.role in ('admin', 'moderator')
  );
$$;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.status = 'active' and p.role = 'admin'
  );
$$;

revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
revoke all on all functions in schema private from public, anon;
grant execute on function private.is_active_member() to authenticated;
grant execute on function private.is_staff()         to authenticated;
grant execute on function private.is_admin()         to authenticated;

-- ---------------------------------------------------------------------------
-- Defensa en profundidad: role y status no cambian desde un JWT de usuario
-- ---------------------------------------------------------------------------
create or replace function private.guard_profile_privileged_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon')
     and (new.role is distinct from old.role or new.status is distinct from old.status) then
    raise exception 'No tienes permiso para cambiar el rol o el estado de una cuenta'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_guard_privileged_columns
  before update on public.profiles
  for each row execute function private.guard_profile_privileged_columns();

-- ---------------------------------------------------------------------------
-- RLS + permisos de profiles
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;

revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (username, full_name, bio, avatar_path, favorite_author, favorite_book_title, onboarded_at)
  on table public.profiles to authenticated;

-- Cualquier integrante activo ve a los demás; cada quien siempre puede leer su propia
-- fila (la app la necesita para detectar que su cuenta fue desactivada).
create policy "profiles: lectura de integrantes activos"
  on public.profiles for select to authenticated
  using ((select private.is_active_member()) or id = (select auth.uid()));

-- Solo el dueño, y solo mientras su cuenta esté activa.
create policy "profiles: edita solo el dueño activo"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) and (select private.is_active_member()))
  with check (id = (select auth.uid()) and (select private.is_active_member()));

-- No hay políticas de insert ni delete: los perfiles los crea accept-invitation (service role).

-- ---------------------------------------------------------------------------
-- invitations
-- ---------------------------------------------------------------------------
create table public.invitations (
  id           uuid primary key default gen_random_uuid(),
  -- Solo se guarda el hash SHA-256 del token; el token en claro se muestra una vez.
  token_hash   text not null unique,
  role         public.user_role not null default 'member',
  note         text,
  invited_by   uuid references public.profiles (id) on delete set null,
  expires_at   timestamptz not null,
  accepted_at  timestamptz,
  accepted_by  uuid references public.profiles (id) on delete set null,
  revoked_at   timestamptz,
  created_at   timestamptz not null default now(),

  constraint invitations_note_len check (note is null or char_length(note) <= 120),
  constraint invitations_not_both check (not (accepted_at is not null and revoked_at is not null)),
  constraint invitations_role_not_admin check (role in ('member', 'moderator'))
);

create index invitations_created_idx on public.invitations (created_at desc);
create index invitations_invited_by_idx on public.invitations (invited_by);
create index invitations_accepted_by_idx on public.invitations (accepted_by);

alter table public.invitations enable row level security;

revoke all on table public.invitations from anon, authenticated;
grant select on table public.invitations to authenticated;
grant update (revoked_at) on table public.invitations to authenticated;

create policy "invitations: lectura solo administrador"
  on public.invitations for select to authenticated
  using ((select private.is_admin()));

-- El administrador solo puede revocar invitaciones que aún no se usaron.
create policy "invitations: revocar pendientes"
  on public.invitations for update to authenticated
  using ((select private.is_admin()) and accepted_at is null)
  with check ((select private.is_admin()) and accepted_at is null);

-- ---------------------------------------------------------------------------
-- Storage: bucket privado de avatares (carpeta por usuario)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "avatars: lectura de integrantes activos"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (select private.is_active_member()));

create policy "avatars: subir en tu carpeta"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_member())
  );

create policy "avatars: reemplazar en tu carpeta"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_member())
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "avatars: borrar en tu carpeta"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

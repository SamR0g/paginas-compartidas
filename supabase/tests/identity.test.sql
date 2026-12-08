-- Pruebas de RLS y permisos de la migración 1 (pgTAP).
-- Ejecutar con la CLI de Supabase:  supabase test db
--
-- Cubre los casos que NO pueden fallar en una app privada: visitante sin sesión,
-- integrante contra datos ajenos, intento de subirse el rol, cuenta desactivada,
-- invitaciones y avatares.

begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

-- ── Fixtures (se ejecutan como superusuario y se deshacen al final) ──────────
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@club.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'ana@club.test'),
  ('00000000-0000-0000-0000-0000000000b2', 'beto@club.test'),
  ('00000000-0000-0000-0000-0000000000c1', 'baja@club.test');

insert into public.profiles (id, full_name, username, role, status, onboarded_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'Admin',  'admin_club', 'admin',  'active',   now()),
  ('00000000-0000-0000-0000-0000000000b1', 'Ana',    'ana',        'member', 'active',   now()),
  ('00000000-0000-0000-0000-0000000000b2', 'Beto',   'beto',       'member', 'active',   now()),
  ('00000000-0000-0000-0000-0000000000c1', 'Baja',   'baja',       'member', 'disabled', now());

insert into public.invitations (id, token_hash, role, expires_at, invited_by) values
  ('10000000-0000-0000-0000-000000000001', 'hash-pendiente', 'member', now() + interval '7 days',
   '00000000-0000-0000-0000-0000000000a1');
insert into public.invitations (id, token_hash, role, expires_at, invited_by, accepted_at, accepted_by) values
  ('10000000-0000-0000-0000-000000000002', 'hash-usada', 'member', now() + interval '7 days',
   '00000000-0000-0000-0000-0000000000a1', now(), '00000000-0000-0000-0000-0000000000b1');

-- ── 1. Visitante sin sesión ──────────────────────────────────────────────────
set local role anon;
select throws_ok(
  $$ select * from public.profiles $$,
  '42501', null,
  'visitante sin sesión no puede leer profiles'
);
select throws_ok(
  $$ select * from public.invitations $$,
  '42501', null,
  'visitante sin sesión no puede leer invitations'
);

-- ── 2. Integrante activo (Ana) ───────────────────────────────────────────────
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated"}';

select is(
  (select count(*)::int from public.profiles),
  4,
  'un integrante activo ve a todos los perfiles'
);

select throws_ok(
  $$ update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000b1' $$,
  '42501', null,
  'un integrante no puede subirse el rol'
);

select throws_ok(
  $$ update public.profiles set status = 'active' where id = '00000000-0000-0000-0000-0000000000b1' $$,
  '42501', null,
  'un integrante no puede cambiar su estado'
);

update public.profiles set bio = 'intento de edición ajena' where id = '00000000-0000-0000-0000-0000000000b2';
select is(
  (select count(*)::int from public.profiles where bio = 'intento de edición ajena'),
  0,
  'un integrante no puede editar el perfil de otro'
);

select is(
  (select count(*)::int from public.invitations),
  0,
  'un integrante no ve invitaciones'
);

select throws_ok(
  $$ insert into public.invitations (token_hash, expires_at) values ('x', now() + interval '1 day') $$,
  '42501', null,
  'un integrante no puede crear invitaciones'
);

select throws_ok(
  $$ insert into public.profiles (id, full_name) values ('00000000-0000-0000-0000-0000000000d1', 'Intruso') $$,
  '42501', null,
  'un integrante no puede insertar perfiles'
);

select throws_ok(
  $$ insert into storage.objects (bucket_id, name, owner)
     values ('avatars', '00000000-0000-0000-0000-0000000000b2/avatar.webp', '00000000-0000-0000-0000-0000000000b1') $$,
  '42501', null,
  'un integrante no puede subir avatares a la carpeta de otro'
);

-- ── 3. Cuenta desactivada (Baja) ─────────────────────────────────────────────
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select is(
  (select count(*)::int from public.profiles),
  1,
  'una cuenta desactivada solo puede ver su propia fila'
);

-- ── 4. Administrador ─────────────────────────────────────────────────────────
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is(
  (select count(*)::int from public.invitations),
  2,
  'el administrador ve todas las invitaciones'
);

update public.invitations set revoked_at = now()
  where id in ('10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002');
select is(
  (select count(*)::int from public.invitations where revoked_at is not null),
  1,
  'el administrador revoca la pendiente pero no la ya usada'
);

select * from finish();
rollback;

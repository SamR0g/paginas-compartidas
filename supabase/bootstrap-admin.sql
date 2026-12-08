-- Crear al PRIMER administrador (se hace una sola vez, a mano).
--
-- 1. En el panel de Supabase: Authentication → Users → Add user → Create new user.
--    Escribe tu correo y una contraseña y marca "Auto Confirm User".
-- 2. En SQL Editor, cambia el correo y tu nombre, y ejecuta:

insert into public.profiles (id, full_name, role)
select id, 'Tu nombre', 'admin'
from auth.users
where email = 'tu-correo@ejemplo.com'
on conflict (id) do update set role = 'admin', status = 'active';

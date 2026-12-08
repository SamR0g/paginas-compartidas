-- Las Edge Functions usan la clave secreta (rol service_role). Supabase ya no concede
-- privilegios por defecto sobre tablas nuevas, así que se otorgan de forma explícita.
-- service_role solo se usa en servidor y omite RLS; anon y authenticated NO cambian.
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.profiles to service_role;
grant select, insert, update, delete on table public.invitations to service_role;

-- Tablas futuras: que service_role las alcance sin repetir el grant.
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;

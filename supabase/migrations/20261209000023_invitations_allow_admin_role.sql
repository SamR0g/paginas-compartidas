-- Las invitaciones ahora pueden otorgar el rol de administración.
alter table public.invitations drop constraint if exists invitations_role_not_admin;

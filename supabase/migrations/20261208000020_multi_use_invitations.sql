-- Invitaciones de uso múltiple (un enlace para todo el grupo).
-- uses cuenta cuántas cuentas se crearon con el enlace; accepted_at se marca solo al agotarse
-- (así "pendiente" = todavía quedan usos y el resto de reglas sigue igual).
alter table public.invitations
  add column max_uses integer not null default 1 check (max_uses between 1 and 200),
  add column uses     integer not null default 0 check (uses >= 0);
update public.invitations set uses = 1 where accepted_at is not null;

create or replace function public.claim_invitation(p_hash text)
returns table (id uuid, role public.user_role)
language sql security definer set search_path = '' as $$
  update public.invitations i
  set uses = i.uses + 1,
      accepted_at = case when i.uses + 1 >= i.max_uses then now() else null end
  where i.token_hash = p_hash and i.accepted_at is null and i.revoked_at is null
    and i.expires_at > now() and i.uses < i.max_uses
  returning i.id, i.role
$$;

create or replace function public.release_invitation(p_id uuid)
returns void
language sql security definer set search_path = '' as $$
  update public.invitations set uses = greatest(uses - 1, 0), accepted_at = null, accepted_by = null where id = p_id
$$;

revoke all on function public.claim_invitation(text), public.release_invitation(uuid) from public, anon, authenticated;
grant execute on function public.claim_invitation(text), public.release_invitation(uuid) to service_role;

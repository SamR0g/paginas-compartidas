-- Notificaciones push (Web Push). Cada dispositivo que las activa guarda aquí su suscripción.
-- Al crearse una notificación, un trigger llama a la Edge Function send-push con pg_net.
-- Las llaves (VAPID) y el secreto del webhook viven en Supabase Vault, NO en este archivo:
--   select vault.create_secret('<llave pública>',  'push_vapid_public');
--   select vault.create_secret('<llave privada>',  'push_vapid_private');
--   select vault.create_secret('<secreto largo>',  'push_hook_secret');
--   select vault.create_secret('https://<proyecto>.supabase.co/functions/v1/send-push', 'push_function_url');
create extension if not exists pg_net with schema extensions;

create table public.push_subscriptions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  endpoint      text not null unique check (endpoint like 'https://%' and char_length(endpoint) <= 1000),
  p256dh        text not null check (char_length(p256dh) <= 200),
  auth          text not null check (char_length(auth) <= 100),
  user_agent    text check (char_length(user_agent) <= 300),
  created_at    timestamptz not null default now(),
  last_used_at  timestamptz
);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
create policy "push: ve las suyas" on public.push_subscriptions for select to authenticated
  using (user_id = (select auth.uid()));
create policy "push: registra las suyas" on public.push_subscriptions for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_active_member()));
create policy "push: actualiza las suyas" on public.push_subscriptions for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "push: borra las suyas" on public.push_subscriptions for delete to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.push_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant select, insert, update, delete on public.push_subscriptions to service_role;

-- Lectura de los secretos para la Edge Function (solo con la clave secreta del servidor).
create or replace function public.push_config()
returns table (vapid_public text, vapid_private text, hook_secret text)
language sql stable security definer set search_path = '' as $$
  select (select decrypted_secret from vault.decrypted_secrets where name = 'push_vapid_public'),
         (select decrypted_secret from vault.decrypted_secrets where name = 'push_vapid_private'),
         (select decrypted_secret from vault.decrypted_secrets where name = 'push_hook_secret')
$$;
revoke all on function public.push_config() from public, anon, authenticated;
grant execute on function public.push_config() to service_role;

-- Al crear una notificación para alguien con dispositivos suscritos, se avisa a send-push.
create or replace function private.on_notification_push() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_url text;
  v_secret text;
begin
  if not exists (select 1 from public.push_subscriptions s where s.user_id = new.user_id) then
    return new;
  end if;
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'push_function_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'push_hook_secret';
  if v_url is null or v_secret is null then
    return new;
  end if;
  perform net.http_post(
    url := v_url,
    body := jsonb_build_object('notification_id', new.id),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', v_secret),
    timeout_milliseconds := 5000
  );
  return new;
exception when others then
  -- Un fallo del envío nunca debe impedir que se guarde la notificación.
  return new;
end $$;
revoke all on function private.on_notification_push() from public, anon, authenticated;
create trigger notifications_push after insert on public.notifications
  for each row execute function private.on_notification_push();

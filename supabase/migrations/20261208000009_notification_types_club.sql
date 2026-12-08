-- Nuevos tipos de notificación (se separa porque ALTER TYPE ... ADD VALUE no se puede usar en la misma transacción).
alter type public.notification_type add value if not exists 'announcement';
alter type public.notification_type add value if not exists 'meeting';
alter type public.notification_type add value if not exists 'poll';

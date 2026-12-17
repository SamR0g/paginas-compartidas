-- Aviso "te dejaron una carta en tu chimenea" (va aparte: ALTER TYPE ... ADD VALUE no puede ir en la misma transacción que lo usa).
alter type public.notification_type add value if not exists 'letter';

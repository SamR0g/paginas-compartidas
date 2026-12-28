-- Avisos para respuestas a comentarios y "me gusta" en comentarios (va aparte del uso: ADD VALUE).
alter type public.notification_type add value if not exists 'reply';
alter type public.notification_type add value if not exists 'comment_like';

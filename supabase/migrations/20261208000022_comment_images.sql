-- Respuestas con imagen: un comentario puede llevar una foto (bucket privado, URLs firmadas).
-- El texto es opcional si hay imagen.
alter table public.post_comments add column image_path text check (char_length(image_path) <= 200);
alter table public.post_comments drop constraint post_comments_body_check;
alter table public.post_comments add constraint post_comments_body_check
  check (char_length(btrim(body)) <= 1000 and (char_length(btrim(body)) >= 1 or image_path is not null));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comment-images', 'comment-images', false, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Rutas: <id de quien sube>/<uuid>.webp
create policy "comment-images: lectura de integrantes activos"
  on storage.objects for select to authenticated
  using (bucket_id = 'comment-images' and (select private.is_active_member()));
create policy "comment-images: subir en tu carpeta"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'comment-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_member())
  );
create policy "comment-images: borra quien la subió o el staff"
  on storage.objects for delete to authenticated
  using (bucket_id = 'comment-images' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_staff())));

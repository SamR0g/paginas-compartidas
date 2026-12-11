-- Publicaciones con fotos: hasta 4 imágenes por publicación (bucket privado, URLs firmadas).
-- El texto pasa a ser opcional cuando hay al menos una foto.
alter table public.posts add column image_paths text[] not null default '{}'
  check (cardinality(image_paths) <= 4);
alter table public.posts drop constraint if exists posts_body_check;
alter table public.posts add constraint posts_body_check
  check (char_length(btrim(body)) <= 2000 and (char_length(btrim(body)) >= 1 or cardinality(image_paths) > 0));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-images', 'post-images', false, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Rutas: <id de quien sube>/<uuid>.webp
create policy "post-images: lectura de integrantes activos"
  on storage.objects for select to authenticated
  using (bucket_id = 'post-images' and (select private.is_active_member()));
create policy "post-images: subir en tu carpeta"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'post-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_member())
  );
create policy "post-images: borra quien la subió o el staff"
  on storage.objects for delete to authenticated
  using (bucket_id = 'post-images' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select private.is_staff())));

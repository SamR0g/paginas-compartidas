-- Anuncios con imagen opcional (bucket privado, URLs firmadas). Sube y borra el staff.
alter table public.announcements add column image_path text check (char_length(image_path) <= 200);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('announcement-images', 'announcement-images', false, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Rutas: <id de quien sube>/<uuid>.webp. Sube y borra el staff; lee todo integrante activo.
create policy "announcement-images: lectura de integrantes activos"
  on storage.objects for select to authenticated
  using (bucket_id = 'announcement-images' and (select private.is_active_member()));
create policy "announcement-images: sube el staff"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'announcement-images' and (storage.foldername(name))[1] = (select auth.uid())::text and (select private.is_staff()));
create policy "announcement-images: borra el staff"
  on storage.objects for delete to authenticated
  using (bucket_id = 'announcement-images' and (select private.is_staff()));
create policy "announcement-images: reemplaza el staff"
  on storage.objects for update to authenticated
  using (bucket_id = 'announcement-images' and (select private.is_staff()));

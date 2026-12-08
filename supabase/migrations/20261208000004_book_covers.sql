-- Portadas subidas por los integrantes al agregar un libro a mano.
-- Bucket público: las portadas de libros no son datos personales y así books.cover_url es una URL https estable.
-- Los nombres llevan un UUID aleatorio; escribir solo se permite en la carpeta propia.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('book-covers', 'book-covers', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "book-covers: subir en tu carpeta"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'book-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.is_active_member())
  );

create policy "book-covers: borrar en tu carpeta"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'book-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

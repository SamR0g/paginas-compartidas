-- Fotos de las reuniones. Bucket PRIVADO (salen personas): se ven con URLs firmadas y solo integrantes activos.
create table public.meeting_photos (
  id          uuid primary key default gen_random_uuid(),
  meeting_id  uuid not null references public.meetings (id) on delete cascade,
  uploaded_by uuid not null references public.profiles (id) on delete cascade,
  path        text not null unique check (char_length(path) <= 200),
  caption     text check (char_length(caption) <= 200),
  created_at  timestamptz not null default now()
);
create index meeting_photos_meeting_idx on public.meeting_photos (meeting_id, created_at);

alter table public.meeting_photos enable row level security;

create policy "meeting_photos: lectura de integrantes activos"
  on public.meeting_photos for select to authenticated
  using ((select private.is_active_member()));
create policy "meeting_photos: sube un integrante activo"
  on public.meeting_photos for insert to authenticated
  with check ((select private.is_active_member()) and uploaded_by = (select auth.uid()));
create policy "meeting_photos: borra quien la subió o el staff"
  on public.meeting_photos for delete to authenticated
  using (uploaded_by = (select auth.uid()) or (select private.is_staff()));

grant select, insert, delete on public.meeting_photos to authenticated;
grant select, insert, update, delete on public.meeting_photos to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('meeting-photos', 'meeting-photos', false, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Rutas: <id de la reunión>/<uuid>.webp
create policy "meeting-photos: lectura de integrantes activos"
  on storage.objects for select to authenticated
  using (bucket_id = 'meeting-photos' and (select private.is_active_member()));
create policy "meeting-photos: subir a una reunión existente"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'meeting-photos'
    and (select private.is_active_member())
    and exists (select 1 from public.meetings m where m.id::text = (storage.foldername(name))[1])
  );
create policy "meeting-photos: borra quien la subió o el staff"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'meeting-photos'
    and (owner_id = (select auth.uid())::text or (select private.is_staff()))
  );

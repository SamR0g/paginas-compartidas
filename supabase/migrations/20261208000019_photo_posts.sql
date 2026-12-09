-- Al subir fotos de una reunión aparece automáticamente una publicación en la Comunidad
-- (y por tanto en Actividad reciente y en las notificaciones). Una por persona y reunión.
alter table public.posts add column meeting_id uuid references public.meetings (id) on delete cascade;
create unique index posts_photos_unique on public.posts (author_id, meeting_id) where meeting_id is not null;

create or replace function private.on_meeting_photo_added() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_title text;
begin
  select title into v_title from public.meetings where id = new.meeting_id;
  insert into public.posts (author_id, kind, body, meeting_id, created_at)
  values (new.uploaded_by, 'post', 'Compartió fotos de la reunión «' || coalesce(v_title, 'del club') || '»', new.meeting_id, new.created_at)
  on conflict do nothing;
  return new;
end $$;
create trigger meeting_photos_post after insert on public.meeting_photos
  for each row execute function private.on_meeting_photo_added();

create or replace function private.on_meeting_photo_removed() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.meeting_photos where meeting_id = old.meeting_id and uploaded_by = old.uploaded_by) then
    delete from public.posts where author_id = old.uploaded_by and meeting_id = old.meeting_id;
  end if;
  return old;
end $$;
create trigger meeting_photos_post_cleanup after delete on public.meeting_photos
  for each row execute function private.on_meeting_photo_removed();

-- Fotos ya subidas.
insert into public.posts (author_id, kind, body, meeting_id, created_at)
select p.uploaded_by, 'post', 'Compartió fotos de la reunión «' || m.title || '»', p.meeting_id, min(p.created_at)
from public.meeting_photos p join public.meetings m on m.id = p.meeting_id
group by p.uploaded_by, p.meeting_id, m.title
on conflict do nothing;

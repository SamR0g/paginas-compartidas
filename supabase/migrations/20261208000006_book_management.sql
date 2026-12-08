-- Gestión del catálogo: solo el administrador borra libros; quien lo agregó (o el staff) puede corregir sus datos;
-- cualquiera puede completar el número de páginas si el libro no lo tiene (para poder ver su avance).

drop policy if exists "books: staff borra" on public.books;
create policy "books: admin borra"
  on public.books for delete to authenticated
  using ((select private.is_admin()));

drop policy if exists "books: staff edita" on public.books;
create policy "books: staff o quien lo agregó edita"
  on public.books for update to authenticated
  using ((select private.is_active_member()) and ((select private.is_staff()) or added_by = (select auth.uid())))
  with check ((select private.is_active_member()) and ((select private.is_staff()) or added_by = (select auth.uid())));

create or replace function public.set_book_pages(p_book_id uuid, p_pages integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select private.is_active_member()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_pages is null or p_pages < 1 or p_pages > 20000 then
    raise exception 'invalid pages' using errcode = '22023';
  end if;
  update public.books set page_count = p_pages where id = p_book_id and page_count is null;
end;
$$;

revoke all on function public.set_book_pages(uuid, integer) from public, anon;
grant execute on function public.set_book_pages(uuid, integer) to authenticated;

-- El administrador también puede limpiar portadas de libros que borra.
create policy "book-covers: admin borra"
  on storage.objects for delete to authenticated
  using (bucket_id = 'book-covers' and (select private.is_admin()));

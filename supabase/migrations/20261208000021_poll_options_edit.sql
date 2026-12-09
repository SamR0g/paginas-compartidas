-- El staff puede corregir el texto y el libro de las opciones de una votación (sin agregar ni quitar opciones con votos).
grant update (label, book_id) on public.poll_options to authenticated;
create policy "poll_options: edita el staff" on public.poll_options for update to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));

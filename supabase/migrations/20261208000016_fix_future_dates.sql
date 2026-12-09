-- Las fechas de inicio/fin de lectura se calculaban en UTC: de noche (hora de México) caían en "mañana".
-- El cliente ya usa la hora del club; esto corrige lo guardado y evita fechas futuras venga de donde venga.
update public.user_books
set started_at  = least(started_at,  (now() at time zone 'America/Mexico_City')::date),
    finished_at = least(finished_at, (now() at time zone 'America/Mexico_City')::date)
where started_at  > (now() at time zone 'America/Mexico_City')::date
   or finished_at > (now() at time zone 'America/Mexico_City')::date;

create or replace function private.clamp_reading_dates() returns trigger
language plpgsql set search_path = '' as $$
declare v_today date := (now() at time zone 'America/Mexico_City')::date;
begin
  if new.started_at  > v_today then new.started_at  := v_today; end if;
  if new.finished_at > v_today then new.finished_at := v_today; end if;
  return new;
end $$;

create trigger user_books_clamp_dates before insert or update on public.user_books
  for each row execute function private.clamp_reading_dates();

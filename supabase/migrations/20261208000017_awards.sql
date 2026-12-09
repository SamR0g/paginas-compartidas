-- Premios literarios: una votación marcada como premio. Al cerrar, la página /premios muestra al ganador.
alter table public.polls add column is_award boolean not null default false;

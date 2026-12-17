-- Más opciones para personalizar la sala navideña: color de la pared, de la alfombra y de los foquitos.
alter table public.fireplaces
  add column wall_color text not null default 'cream'
    check (wall_color in ('cream', 'sage', 'blush', 'mist', 'forest', 'wine')),
  add column rug_color text not null default 'red'
    check (rug_color in ('red', 'green', 'blue', 'purple')),
  add column lights text not null default 'multi'
    check (lights in ('multi', 'warm', 'icy', 'classic'));

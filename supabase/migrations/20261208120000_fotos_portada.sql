-- Fotos de las dos primeras polaroids de la cabecera de la portada (1 = izquierda, 2 = derecha).
-- La tercera es siempre la portada del libro del mes. Sin foto, la web enseña el recuadro de color.
-- No llevan pie: la tercera polaroid tapa la parte de abajo de las dos.

create table public.fotos_portada (
  posicion    smallint primary key check (posicion in (1, 2)),
  url         text,
  updated_at  timestamptz not null default now()
);

alter table public.fotos_portada enable row level security;

create policy "fotos portada públicas" on public.fotos_portada for select using (true);
create policy "org gestiona fotos portada" on public.fotos_portada for all using (public.es_organizadora()) with check (public.es_organizadora());

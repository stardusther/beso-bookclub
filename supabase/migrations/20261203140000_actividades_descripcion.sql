-- Actividades: texto largo, «fecha por concretar» y un botón con enlace externo
-- (p. ej. «Reservar el libro» en la web de la editorial).
alter table public.actividades
  add column descripcion         text check (length(descripcion) <= 6000),
  add column fecha_por_concretar boolean not null default false,
  add column enlace_texto        text check (length(enlace_texto) <= 60),
  add column enlace_url          text check (enlace_url ~ '^https?://');

comment on column public.actividades.fecha_por_concretar is
  'Si es true, inicio guarda una fecha de relleno (2099-12-31) para ordenarla al final y no se muestra.';

-- Las columnas nuevas van al final para poder usar «create or replace».
create or replace view public.actividades_publicas
with (security_invoker = false) as
  select a.id, a.titulo, a.tipo, a.etiqueta, a.inicio, a.fin, a.lugar, a.lugar_url,
         a.nota, a.aforo, a.precio, a.lista_espera, a.imagen_url,
         coalesce(c.confirmadas, 0)::int as ocupadas,
         coalesce(c.en_espera, 0)::int  as en_espera,
         a.descripcion, a.fecha_por_concretar, a.enlace_texto, a.enlace_url
  from public.actividades a
  left join lateral (
    select count(*) filter (where i.estado = 'confirmada') as confirmadas,
           count(*) filter (where i.estado = 'espera')     as en_espera
    from public.inscripciones i where i.actividad_id = a.id
  ) c on true
  where a.publicada;

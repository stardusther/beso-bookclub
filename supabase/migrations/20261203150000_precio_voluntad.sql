-- «La voluntad»: sin precio fijo (p. ej. free tour con propina a las guías).
alter table public.actividades add column precio_voluntad boolean not null default false;

create or replace view public.actividades_publicas
with (security_invoker = false) as
  select a.id, a.titulo, a.tipo, a.etiqueta, a.inicio, a.fin, a.lugar, a.lugar_url,
         a.nota, a.aforo, a.precio, a.lista_espera, a.imagen_url,
         coalesce(c.confirmadas, 0)::int as ocupadas,
         coalesce(c.en_espera, 0)::int  as en_espera,
         a.descripcion, a.fecha_por_concretar, a.enlace_texto, a.enlace_url,
         a.precio_voluntad
  from public.actividades a
  left join lateral (
    select count(*) filter (where i.estado = 'confirmada') as confirmadas,
           count(*) filter (where i.estado = 'espera')     as en_espera
    from public.inscripciones i where i.actividad_id = a.id
  ) c on true
  where a.publicada;

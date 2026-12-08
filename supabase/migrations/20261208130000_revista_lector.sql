-- BESO Magazine en la web: páginas para leerla, aviso por email de número nuevo y contador.
-- El PDF se sigue descargando del enlace de siempre (Drive, Canva…): aquí solo van las imágenes de las páginas.

alter table public.magazines
  add column paginas          text[] not null default '{}',  -- URL de la imagen de cada página, en orden
  add column aviso_enviado_at timestamptz;                   -- cuándo se avisó por email (null: aún no)

-- Contador anónimo: solo cuenta, no guarda quién ni desde dónde.
create table public.magazine_visitas (
  id           bigint generated always as identity primary key,
  magazine_id  uuid not null references public.magazines(id) on delete cascade,
  tipo         text not null check (tipo in ('lectura', 'descarga')),
  created_at   timestamptz not null default now()
);
create index magazine_visitas_idx on public.magazine_visitas (magazine_id, tipo);

alter table public.magazine_visitas enable row level security;
create policy "org ve visitas de la revista" on public.magazine_visitas for select using (public.es_organizadora());

-- La web suma una lectura (al abrir el lector) o una descarga (al pulsar «Descargar PDF»).
create or replace function public.contar_magazine(p_numero integer, p_tipo text)
returns void
language sql security definer set search_path = public
as $$
  insert into public.magazine_visitas (magazine_id, tipo)
  select id, p_tipo from public.magazines where numero = p_numero and p_tipo in ('lectura', 'descarga');
$$;

-- Totales por número para el panel (con RLS: solo organizadoras ven filas).
create or replace function public.contador_magazines()
returns table (magazine_id uuid, lecturas integer, descargas integer)
language sql stable security invoker set search_path = public
as $$
  select magazine_id,
         (count(*) filter (where tipo = 'lectura'))::int,
         (count(*) filter (where tipo = 'descarga'))::int
  from public.magazine_visitas
  group by magazine_id;
$$;

revoke execute on function public.contar_magazine(integer, text) from public, anon, authenticated;
grant execute on function public.contar_magazine(integer, text) to anon, authenticated;
revoke execute on function public.contador_magazines() from public, anon;
grant execute on function public.contador_magazines() to authenticated;

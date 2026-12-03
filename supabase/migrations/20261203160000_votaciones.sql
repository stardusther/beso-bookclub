-- Votación del libro del mes siguiente.
-- Cualquiera vota con su email (un voto por email y votación; volver a votar cambia el voto).
-- Los resultados se ven al votar (los devuelve votar()) y al cerrar (resultados_votacion()).

create table public.votaciones (
  id           uuid primary key default gen_random_uuid(),
  mes          date not null unique check (extract(day from mes) = 1),  -- mes del libro que se elige
  cierra_at    timestamptz not null,
  ganadora_id  uuid,                                                    -- se rellena al anunciarla
  created_at   timestamptz not null default now()
);

create table public.candidatas (
  id           uuid primary key default gen_random_uuid(),
  votacion_id  uuid not null references public.votaciones(id) on delete cascade,
  titulo       text not null check (length(titulo) between 1 and 200),
  autora       text not null check (length(autora) between 1 and 200),
  paginas      integer not null check (paginas > 0),
  portada_url  text,
  orden        smallint not null default 0
);
create index candidatas_votacion_idx on public.candidatas (votacion_id, orden);

alter table public.votaciones
  add constraint votaciones_ganadora_fk foreign key (ganadora_id) references public.candidatas(id) on delete set null;

create table public.votos (
  id            uuid primary key default gen_random_uuid(),
  votacion_id   uuid not null references public.votaciones(id) on delete cascade,
  candidata_id  uuid not null references public.candidatas(id) on delete cascade,
  email         citext not null,
  created_at    timestamptz not null default now(),
  unique (votacion_id, email)
);
create index votos_candidata_idx on public.votos (candidata_id);

alter table public.votaciones enable row level security;
alter table public.candidatas enable row level security;
alter table public.votos      enable row level security;

create policy "votaciones públicas" on public.votaciones for select using (true);
create policy "candidatas públicas" on public.candidatas for select using (true);
create policy "org gestiona votaciones" on public.votaciones for all using (public.es_organizadora()) with check (public.es_organizadora());
create policy "org gestiona candidatas" on public.candidatas for all using (public.es_organizadora()) with check (public.es_organizadora());
-- Los votos (con emails) solo los ven las organizadoras.
create policy "org gestiona votos"      on public.votos      for all using (public.es_organizadora()) with check (public.es_organizadora());

-- Recuento por candidata (sin emails).
create or replace function public._recuento(p_votacion uuid)
returns table (candidata_id uuid, votos integer)
language sql stable security definer set search_path = public
as $$
  select c.id, count(v.id)::int
  from public.candidatas c left join public.votos v on v.candidata_id = c.id
  where c.votacion_id = p_votacion
  group by c.id;
$$;

-- Votar (o cambiar el voto) y devolver cómo va.
create or replace function public.votar(p_candidata uuid, p_email text)
returns table (candidata_id uuid, votos integer)
language plpgsql security definer set search_path = public
as $$
#variable_conflict use_column
declare
  v_votacion uuid;
  v_cierra   timestamptz;
  v_ganadora uuid;
begin
  select c.votacion_id, vo.cierra_at, vo.ganadora_id into v_votacion, v_cierra, v_ganadora
  from public.candidatas c join public.votaciones vo on vo.id = c.votacion_id
  where c.id = p_candidata;
  if v_votacion is null then raise exception 'candidata_no_encontrada'; end if;
  if v_ganadora is not null or now() >= v_cierra then raise exception 'votacion_cerrada'; end if;

  insert into public.votos (votacion_id, candidata_id, email)
  values (v_votacion, p_candidata, lower(trim(p_email)))
  on conflict (votacion_id, email) do update set candidata_id = excluded.candidata_id, created_at = now();

  return query select * from public._recuento(v_votacion);
end;
$$;

-- Resultados públicos: solo cuando ya hay ganadora.
create or replace function public.resultados_votacion(p_votacion uuid)
returns table (candidata_id uuid, votos integer)
language sql stable security definer set search_path = public
as $$
  select r.* from public._recuento(p_votacion) r
  where exists (select 1 from public.votaciones where id = p_votacion and ganadora_id is not null);
$$;

revoke execute on function public._recuento(uuid)           from public, anon, authenticated;
revoke execute on function public.votar(uuid, text)         from public, anon, authenticated;
revoke execute on function public.resultados_votacion(uuid) from public, anon, authenticated;
grant execute on function public.votar(uuid, text)         to anon, authenticated;
grant execute on function public.resultados_votacion(uuid) to anon, authenticated;

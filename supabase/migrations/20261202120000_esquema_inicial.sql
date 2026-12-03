-- BESO bookclub: esquema inicial
-- Todo lo público se lee con políticas RLS; todo lo que escribe la gente
-- (apuntarse, unirse al club, cancelar) pasa por funciones SECURITY DEFINER
-- que validan y bloquean filas para que el aforo nunca se pase.

create extension if not exists citext;

-- ---------------------------------------------------------------------------
-- Organizadoras: quién puede entrar al panel (por email)
-- ---------------------------------------------------------------------------
create table public.organizadoras (
  email       citext primary key,
  nombre      text not null,
  created_at  timestamptz not null default now()
);

create or replace function public.es_organizadora()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.organizadoras
    where email = (auth.jwt() ->> 'email')::citext
  );
$$;

-- ---------------------------------------------------------------------------
-- Actividades
-- ---------------------------------------------------------------------------
create type public.tipo_actividad as enum ('lectura', 'especial', 'taller');

create table public.actividades (
  id              uuid primary key default gen_random_uuid(),
  titulo          text not null check (length(titulo) between 1 and 200),
  tipo            public.tipo_actividad not null default 'lectura',
  etiqueta        text,                       -- p. ej. «Besoquedada navideña»
  inicio          timestamptz not null,
  fin             timestamptz,
  lugar           text not null,
  lugar_url       text,                       -- si está vacío se genera un enlace a Maps
  nota            text,
  aforo           integer not null check (aforo > 0),
  precio          numeric(7,2) not null default 0 check (precio >= 0),
  lista_espera    boolean not null default true,
  recordatorio    boolean not null default true,
  recordatorio_enviado_at timestamptz,
  imagen_url      text,
  publicada       boolean not null default true,
  created_at      timestamptz not null default now(),
  check (fin is null or fin > inicio)
);
create index actividades_inicio_idx on public.actividades (inicio);

-- ---------------------------------------------------------------------------
-- Libro del mes
-- ---------------------------------------------------------------------------
create table public.libros (
  id                  uuid primary key default gen_random_uuid(),
  mes                 date not null unique check (extract(day from mes) = 1),
  titulo              text not null,
  autora              text not null,
  sinopsis            text,
  etiquetas           text[] not null default '{}',
  paginas             integer not null check (paginas > 0),
  portada_url         text,
  donde_comprar       jsonb not null default '[]'::jsonb,  -- [{nombre, nota, url}]
  enlace_comentarios  text,                                -- grupo/canal de los domingos
  actividad_final_id  uuid references public.actividades(id) on delete set null,
  created_at          timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Inscripciones a actividades
-- ---------------------------------------------------------------------------
create type public.estado_inscripcion as enum ('confirmada', 'espera', 'cancelada');

create table public.inscripciones (
  id            uuid primary key default gen_random_uuid(),
  actividad_id  uuid not null references public.actividades(id) on delete cascade,
  nombre        text not null check (length(nombre) between 1 and 120),
  email         citext not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  estado        public.estado_inscripcion not null,
  token         uuid not null unique default gen_random_uuid(),  -- para cancelar desde el email
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create unique index inscripciones_una_por_persona
  on public.inscripciones (actividad_id, email) where estado <> 'cancelada';
create index inscripciones_actividad_idx on public.inscripciones (actividad_id, estado, created_at);

-- ---------------------------------------------------------------------------
-- Miembros del club (+ agenda por email)
-- ---------------------------------------------------------------------------
create table public.miembros (
  id                uuid primary key default gen_random_uuid(),
  nombre            text not null check (length(nombre) between 1 and 120),
  email             citext not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  instagram         text not null check (length(instagram) between 2 and 60),
  quiere_agenda     boolean not null default true,
  anadida_grupo     boolean not null default false,
  consentimiento_at timestamptz not null default now(),
  token             uuid not null unique default gen_random_uuid(),  -- para darse de baja
  created_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- BESO Magazine
-- ---------------------------------------------------------------------------
create table public.magazines (
  id          uuid primary key default gen_random_uuid(),
  numero      integer not null unique check (numero > 0),
  titulo      text not null,
  enlace      text not null,
  portada_url text,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Vista pública de actividades con plazas ocupadas (sin datos personales)
-- ---------------------------------------------------------------------------
create view public.actividades_publicas
with (security_invoker = false) as
  select a.id, a.titulo, a.tipo, a.etiqueta, a.inicio, a.fin, a.lugar, a.lugar_url,
         a.nota, a.aforo, a.precio, a.lista_espera, a.imagen_url,
         coalesce(c.confirmadas, 0)::int as ocupadas,
         coalesce(c.en_espera, 0)::int  as en_espera
  from public.actividades a
  left join lateral (
    select count(*) filter (where i.estado = 'confirmada') as confirmadas,
           count(*) filter (where i.estado = 'espera')     as en_espera
    from public.inscripciones i where i.actividad_id = a.id
  ) c on true
  where a.publicada;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.organizadoras enable row level security;
alter table public.actividades   enable row level security;
alter table public.libros        enable row level security;
alter table public.inscripciones enable row level security;
alter table public.miembros      enable row level security;
alter table public.magazines     enable row level security;

-- Lectura pública
create policy "libros públicos"      on public.libros      for select using (true);
create policy "magazines públicas"   on public.magazines   for select using (true);
create policy "actividades públicas" on public.actividades for select using (publicada or public.es_organizadora());

-- Organizadoras: todo
create policy "org gestiona actividades"   on public.actividades   for all using (public.es_organizadora()) with check (public.es_organizadora());
create policy "org gestiona libros"        on public.libros        for all using (public.es_organizadora()) with check (public.es_organizadora());
create policy "org gestiona inscripciones" on public.inscripciones for all using (public.es_organizadora()) with check (public.es_organizadora());
create policy "org gestiona miembros"      on public.miembros      for all using (public.es_organizadora()) with check (public.es_organizadora());
create policy "org gestiona magazines"     on public.magazines     for all using (public.es_organizadora()) with check (public.es_organizadora());
create policy "org ve organizadoras"       on public.organizadoras for select using (public.es_organizadora());
create policy "org gestiona organizadoras" on public.organizadoras for all using (public.es_organizadora()) with check (public.es_organizadora());

grant select on public.actividades_publicas to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Funciones públicas
-- ---------------------------------------------------------------------------

-- Apuntarse: bloquea la actividad para que dos personas no cojan la última plaza.
create or replace function public.inscribirse(p_actividad uuid, p_nombre text, p_email text)
returns table (estado public.estado_inscripcion, token uuid, ya_estaba boolean)
language plpgsql security definer set search_path = public
as $$
declare
  v_act      public.actividades;
  v_ocupadas integer;
  v_existe   public.inscripciones;
  v_estado   public.estado_inscripcion;
  v_nueva    public.inscripciones;
begin
  select * into v_act from public.actividades where id = p_actividad and publicada for update;
  if not found then
    raise exception 'actividad_no_encontrada' using errcode = 'P0002';
  end if;
  if v_act.inicio < now() then
    raise exception 'actividad_pasada' using errcode = 'P0001';
  end if;

  select * into v_existe from public.inscripciones i
   where i.actividad_id = p_actividad and i.email = p_email::citext and i.estado <> 'cancelada';
  if found then
    return query select v_existe.estado, v_existe.token, true;
    return;
  end if;

  select count(*) into v_ocupadas from public.inscripciones i
   where i.actividad_id = p_actividad and i.estado = 'confirmada';

  if v_ocupadas < v_act.aforo then
    v_estado := 'confirmada';
  elsif v_act.lista_espera then
    v_estado := 'espera';
  else
    raise exception 'actividad_completa' using errcode = 'P0001';
  end if;

  insert into public.inscripciones (actividad_id, nombre, email, estado)
  values (p_actividad, trim(p_nombre), lower(trim(p_email)), v_estado)
  returning * into v_nueva;

  return query select v_nueva.estado, v_nueva.token, false;
end;
$$;

-- Cancelar con el token del email. Si se libera una plaza confirmada,
-- pasa la primera de la lista de espera y se devuelve para avisarla.
create or replace function public.cancelar_inscripcion(p_token uuid)
returns table (promovida_id uuid)
language plpgsql security definer set search_path = public
as $$
declare
  v_ins public.inscripciones;
begin
  select * into v_ins from public.inscripciones where token = p_token;
  if not found or v_ins.estado = 'cancelada' then
    return;
  end if;
  perform 1 from public.actividades where id = v_ins.actividad_id for update;

  update public.inscripciones set estado = 'cancelada', updated_at = now() where id = v_ins.id;

  if v_ins.estado = 'confirmada' then
    return query select * from public.promover_espera(v_ins.actividad_id);
  end if;
end;
$$;

-- Pasa a confirmadas a las primeras de la lista de espera mientras haya hueco.
-- La usan cancelar_inscripcion y el panel (al quitar a alguien o subir el aforo).
create or replace function public.promover_espera(p_actividad uuid)
returns table (promovida_id uuid)
language plpgsql security definer set search_path = public
as $$
declare
  v_aforo    integer;
  v_ocupadas integer;
  v_sig      uuid;
begin
  select aforo into v_aforo from public.actividades where id = p_actividad for update;
  loop
    select count(*) into v_ocupadas from public.inscripciones
     where actividad_id = p_actividad and estado = 'confirmada';
    exit when v_ocupadas >= v_aforo;
    select id into v_sig from public.inscripciones
     where actividad_id = p_actividad and estado = 'espera'
     order by created_at limit 1 for update skip locked;
    exit when v_sig is null;
    update public.inscripciones set estado = 'confirmada', updated_at = now() where id = v_sig;
    promovida_id := v_sig;
    return next;
  end loop;
end;
$$;

-- Unirse al club (si ya existe el email, actualiza sus datos).
create or replace function public.unirse_club(p_nombre text, p_email text, p_instagram text, p_quiere_agenda boolean)
returns boolean  -- true si es nueva
language plpgsql security definer set search_path = public
as $$
declare
  v_nueva boolean;
  v_ig text := '@' || ltrim(trim(p_instagram), '@');
begin
  insert into public.miembros (nombre, email, instagram, quiere_agenda)
  values (trim(p_nombre), lower(trim(p_email)), v_ig, p_quiere_agenda)
  on conflict (email) do update
    set nombre = excluded.nombre, instagram = excluded.instagram,
        quiere_agenda = excluded.quiere_agenda, consentimiento_at = now()
  returning (xmax = 0) into v_nueva;
  return v_nueva;
end;
$$;

-- Darse de baja de la agenda con el token del email.
create or replace function public.baja_agenda(p_token uuid)
returns boolean
language sql security definer set search_path = public
as $$
  update public.miembros set quiere_agenda = false where token = p_token returning true;
$$;

-- Datos mínimos de una inscripción para la página de cancelar (sin email).
create or replace function public.ver_inscripcion(p_token uuid)
returns table (nombre text, estado public.estado_inscripcion, titulo text, inicio timestamptz, lugar text)
language sql stable security definer set search_path = public
as $$
  select i.nombre, i.estado, a.titulo, a.inicio, a.lugar
  from public.inscripciones i join public.actividades a on a.id = i.actividad_id
  where i.token = p_token;
$$;

-- Solo estas funciones son llamables desde la web pública.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.inscribirse(uuid, text, text)              to anon, authenticated;
grant execute on function public.cancelar_inscripcion(uuid)                 to anon, authenticated;
grant execute on function public.unirse_club(text, text, text, boolean)     to anon, authenticated;
grant execute on function public.baja_agenda(uuid)                          to anon, authenticated;
grant execute on function public.ver_inscripcion(uuid)                      to anon, authenticated;
grant execute on function public.es_organizadora()                          to anon, authenticated;

-- Versión para el panel: comprueba que quien llama es organizadora.
create or replace function public.org_promover_espera(p_actividad uuid)
returns table (promovida_id uuid)
language plpgsql security definer set search_path = public
as $$
begin
  if not public.es_organizadora() then
    raise exception 'no_autorizada' using errcode = '42501';
  end if;
  return query select * from public.promover_espera(p_actividad);
end;
$$;
grant execute on function public.org_promover_espera(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Fotos (portadas, carteles)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('imagenes', 'imagenes', true, 5 * 1024 * 1024, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "imagenes públicas" on storage.objects for select using (bucket_id = 'imagenes');
create policy "org sube imagenes" on storage.objects for insert with check (bucket_id = 'imagenes' and public.es_organizadora());
create policy "org cambia imagenes" on storage.objects for update using (bucket_id = 'imagenes' and public.es_organizadora());
create policy "org borra imagenes" on storage.objects for delete using (bucket_id = 'imagenes' and public.es_organizadora());

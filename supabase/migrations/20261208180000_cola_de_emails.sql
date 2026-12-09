-- Envíos grandes repartidos en varios días.
--
-- Brevo, en el plan gratuito, deja mandar unos 300 emails al día. La agenda y el aviso de
-- la revista van a todas las que los pidieron, así que, cuando el club crezca, no cabrán en
-- un día. En vez de mandarlos de golpe, se meten en una cola: hoy sale lo que quepa y el
-- resto, los días siguientes, con el aviso diario de las 10:00.
--
-- Los emails de una sola persona (confirmaciones, recordatorios, lista de espera…) no pasan
-- por la cola: salen al momento, pero se cuentan, y la cola les deja siempre un hueco.

-- Un envío grande: «Agenda de diciembre», «BESO Magazine #3»…
create table public.envios (
  id          uuid primary key default gen_random_uuid(),
  titulo      text not null,
  creado_por  text not null,          -- email de la organizadora que lo mandó
  created_at  timestamptz not null default now()
);

-- Un email por destinataria. Cuando sale, se borra el contenido (`html`): solo hace falta
-- para enviarlo. Las filas enviadas se borran del todo a los 30 días (cron diario).
create table public.cola_emails (
  id          bigint generated always as identity primary key,
  envio_id    uuid not null references public.envios(id) on delete cascade,
  email       text not null,
  nombre      text,
  asunto      text not null,
  html        text,
  tomado_at   timestamptz,            -- cuándo lo cogió un envío en marcha
  enviado_at  timestamptz,
  intentos    smallint not null default 0,
  fallido     boolean not null default false  -- tras 3 intentos fallidos no se reintenta
);
create index cola_emails_envio_idx on public.cola_emails (envio_id);
create index cola_emails_pendientes_idx on public.cola_emails (id) where enviado_at is null and not fallido;

-- Cuántos emails han salido cada día (en hora de Granada), contando todos.
create table public.emails_por_dia (
  dia       date primary key,
  enviados  integer not null default 0
);

-- Las organizadoras pueden ver cómo va cada envío; escribir solo lo hace el servidor.
alter table public.envios         enable row level security;
alter table public.cola_emails    enable row level security;
alter table public.emails_por_dia enable row level security;
create policy "org ve envios"         on public.envios         for select using (public.es_organizadora());
create policy "org ve cola"           on public.cola_emails    for select using (public.es_organizadora());
create policy "org ve emails por dia" on public.emails_por_dia for select using (public.es_organizadora());

-- Cómo va cada envío, para el panel.
create view public.envios_resumen with (security_invoker = true) as
  select e.id, e.titulo, e.created_at,
         count(c.id)::int                                             as total,
         count(c.id) filter (where c.enviado_at is not null)::int     as enviados,
         count(c.id) filter (where c.enviado_at is null and not c.fallido)::int as pendientes,
         count(c.id) filter (where c.fallido)::int                    as fallidos
  from public.envios e
  left join public.cola_emails c on c.envio_id = e.id
  group by e.id;
grant select on public.envios_resumen to authenticated;

-- De dónde sale cada envío, para enseñarlo junto a la agenda o la revista.
alter table public.agendas_enviadas add column envio_id uuid references public.envios(id) on delete set null;
alter table public.magazines        add column aviso_envio_id uuid references public.envios(id) on delete set null;

-- Suma `p_n` emails al contador de hoy y devuelve el total de hoy.
create or replace function public.sumar_emails(p_n integer)
returns integer
language sql security definer set search_path = public
as $$
  insert into public.emails_por_dia as d (dia, enviados)
  values ((now() at time zone 'Europe/Madrid')::date, p_n)
  on conflict (dia) do update set enviados = d.enviados + excluded.enviados
  returning enviados;
$$;

-- Coge hasta `p_max` emails pendientes, en orden, y los marca como cogidos para que otro
-- envío a la vez no los mande también. Si uno se quedó cogido más de 15 minutos (el envío
-- se cortó), se puede volver a coger.
create or replace function public.tomar_cola(p_max integer)
returns setof public.cola_emails
language sql security definer set search_path = public
as $$
  update public.cola_emails c
     set tomado_at = now(), intentos = c.intentos + 1
   where c.id in (
     select id from public.cola_emails
      where enviado_at is null and not fallido
        and (tomado_at is null or tomado_at < now() - interval '15 minutes')
      order by id
      limit greatest(p_max, 0)
      for update skip locked)
  returning c.*;
$$;

revoke execute on function public.sumar_emails(integer) from public, anon, authenticated;
revoke execute on function public.tomar_cola(integer)   from public, anon, authenticated;
grant  execute on function public.sumar_emails(integer) to service_role;
grant  execute on function public.tomar_cola(integer)   to service_role;

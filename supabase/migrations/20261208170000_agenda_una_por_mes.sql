-- La agenda se manda una sola vez al mes. Antes se podía mandar dos veces sin querer
-- (otro clic, o dos organizadoras a la vez) y a todo el club le llegaba repetida.
-- Se apunta el mes antes de enviar: la clave primaria hace que solo un envío pueda
-- apuntarlo, así que el segundo se para aunque lleguen a la vez.

create table public.agendas_enviadas (
  mes           date primary key,               -- primer día del mes
  enviada_at    timestamptz not null default now(),
  enviada_por   text not null,                  -- email de la organizadora que la mandó
  destinatarias integer                         -- a cuántas se mandó (se rellena al acabar)
);

alter table public.agendas_enviadas enable row level security;
create policy "org gestiona agendas enviadas" on public.agendas_enviadas
  for all using (public.es_organizadora()) with check (public.es_organizadora());

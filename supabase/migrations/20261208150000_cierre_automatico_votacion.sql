-- Cierre automático de la votación: al pasar `cierra_at`, gana sola la candidata con más votos
-- y pasa a ser el libro de ese mes (igual que «Anunciar ganadora» en el panel).
-- Si hay empate o nadie ha votado, no se anuncia sola: se avisa a las organizadoras para que elijan.
-- Cada votación se revisa una sola vez (`cierre_revisado_at`): si después se quita la ganadora
-- en el panel, no se vuelve a anunciar sola.

alter table public.votaciones add column cierre_revisado_at timestamptz;

-- Las votaciones que ya tienen ganadora no hay que revisarlas.
update public.votaciones set cierre_revisado_at = now() where ganadora_id is not null;

create or replace function public.cerrar_votaciones_vencidas()
returns table (votacion_id uuid, mes date, ganadora text, votos integer, empatadas text[])
language plpgsql security definer set search_path = public
as $$
#variable_conflict use_column
declare
  votacion    record;
  mas_votadas uuid[];   -- las candidatas con más votos (más de una si hay empate)
  max_votos   integer;
  elegida     public.candidatas;
begin
  for votacion in
    select id, mes from public.votaciones
    where ganadora_id is null and cierre_revisado_at is null and cierra_at <= now()
    for update skip locked   -- si dos visitas llegan a la vez, solo una la cierra
  loop
    -- Se marca como revisada pase lo que pase, para no volver a mirarla.
    update public.votaciones set cierre_revisado_at = now() where id = votacion.id;

    -- Recuento: cuántos votos tiene la primera y quiénes llegan a esos votos.
    with recuento as (select * from public._recuento(votacion.id))
    select max(r.votos), array_agg(r.candidata_id) filter (where r.votos = (select max(votos) from recuento))
    into max_votos, mas_votadas
    from recuento r;

    if max_votos is null then
      continue; -- la votación no tiene candidatas
    end if;

    if max_votos = 0 or cardinality(mas_votadas) > 1 then
      -- Empate (o nadie ha votado): no se anuncia sola, lo deciden las organizadoras.
      return query
        select votacion.id, votacion.mes, null::text, max_votos,
               array(select c.titulo from public.candidatas c where c.id = any(mas_votadas) order by c.orden);
      continue;
    end if;

    -- Hay una ganadora clara: se anuncia y pasa a ser el libro del mes (como «Anunciar ganadora»).
    select * into elegida from public.candidatas where id = mas_votadas[1];

    update public.votaciones set ganadora_id = elegida.id where id = votacion.id;

    insert into public.libros (mes, titulo, autora, paginas, portada_url)
    values (votacion.mes, elegida.titulo, elegida.autora, elegida.paginas, elegida.portada_url)
    on conflict (mes) do update
      set titulo      = excluded.titulo,
          autora      = excluded.autora,
          paginas     = excluded.paginas,
          portada_url = coalesce(excluded.portada_url, public.libros.portada_url);

    return query select votacion.id, votacion.mes, elegida.titulo, max_votos, null::text[];
  end loop;
end;
$$;

-- La llama el servidor (portada, panel y cron diario) con la clave secreta: nadie más.
revoke execute on function public.cerrar_votaciones_vencidas() from public, anon, authenticated;
grant execute on function public.cerrar_votaciones_vencidas() to service_role;

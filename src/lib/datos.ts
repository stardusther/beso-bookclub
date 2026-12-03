import "server-only";
import { supabasePublico } from "./supabase/server";
import { mesActual } from "./fechas";
import type { ActividadPublica, Libro, Magazine, Recuento, Votacion } from "./tipos";

/** Todo lo que necesita la portada, en paralelo. */
export async function datosPortada() {
  const sb = supabasePublico();
  const mes = mesActual();
  const ahora = new Date().toISOString();
  const [libro, actividades, leidos, magazine, votacion] = await Promise.all([
    sb.from("libros").select("*").eq("mes", mes).maybeSingle<Libro>(),
    sb.from("actividades_publicas").select("*").gte("inicio", ahora).order("inicio").returns<ActividadPublica[]>(),
    sb.from("libros").select("id, mes, titulo, autora, portada_url").lt("mes", mes).order("mes", { ascending: false }).limit(24),
    sb.from("magazines").select("*").order("numero", { ascending: false }).limit(1).maybeSingle<Magazine>(),
    // Votación del libro de un mes que aún no ha empezado (abierta o con ganadora recién anunciada).
    sb.from("votaciones").select("*, candidatas!candidatas_votacion_id_fkey(*)").gt("mes", mes).order("mes").limit(1).maybeSingle<Votacion>(),
  ]);
  for (const r of [libro, actividades, leidos, magazine, votacion]) if (r.error) throw r.error;
  let resultados: Recuento | null = null;
  if (votacion.data?.ganadora_id) {
    const { data } = await sb.rpc("resultados_votacion", { p_votacion: votacion.data.id });
    resultados = Object.fromEntries(((data ?? []) as { candidata_id: string; votos: number }[]).map((r) => [r.candidata_id, r.votos]));
  }
  const v = votacion.data;
  if (v) v.candidatas.sort((a, b) => a.orden - b.orden);
  return {
    mes,
    libro: libro.data,
    actividades: (actividades.data ?? []).map((a) => ({ ...a, precio: Number(a.precio) })),
    leidos: (leidos.data ?? []) as Pick<Libro, "id" | "mes" | "titulo" | "autora" | "portada_url">[],
    magazine: magazine.data,
    votacion: v && v.candidatas.length > 0 ? v : null,
    resultados,
    votacionCerrada: !!v && new Date(v.cierra_at).getTime() <= Date.now(),
  };
}

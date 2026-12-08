import "server-only";
import { after } from "next/server";
import { supabasePublico, supabasePublicoSinMemoria } from "./supabase/server";
import { mesActual } from "./fechas";
import { avisarOrganizadoras, cerrarVotacionesVencidas } from "./votaciones";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ActividadPublica, FotoPortada, Libro, Magazine, Recuento, Votacion } from "./tipos";

/**
 * Todo lo que necesita la portada.
 * Si la votación acaba de vencer y aún no se ha cerrado, la cierra (ver lib/votaciones.ts)
 * y vuelve a leer, para que quien entra ya vea la ganadora.
 */
export async function datosPortada() {
  const datos = await leerPortada(supabasePublico());
  const votacion = datos.votacion;
  const porCerrar = votacion && datos.votacionCerrada && !votacion.ganadora_id && !votacion.cierre_revisado_at;
  if (!porCerrar) return datos;

  const cierres = await cerrarVotacionesVencidas();
  if (!cierres.length) return datos;
  after(() => avisarOrganizadoras(cierres)); // el email sale después de responder: la página no espera
  return leerPortada(supabasePublicoSinMemoria());
}

/** Lee de Supabase todo lo de la portada, en paralelo. */
async function leerPortada(sb: SupabaseClient) {
  const mes = mesActual();
  const ahora = new Date().toISOString();
  const [libro, actividades, leidos, magazine, votacion, fotos] = await Promise.all([
    sb.from("libros").select("*").eq("mes", mes).maybeSingle<Libro>(),
    sb.from("actividades_publicas").select("*").gte("inicio", ahora).order("inicio").returns<ActividadPublica[]>(),
    sb.from("libros").select("id, mes, titulo, autora, portada_url").lt("mes", mes).order("mes", { ascending: false }).limit(24),
    sb.from("magazines").select("*").order("numero", { ascending: false }).limit(1).maybeSingle<Magazine>(),
    // Votación del libro de un mes que aún no ha empezado (abierta o con ganadora recién anunciada).
    sb.from("votaciones").select("*, candidatas!candidatas_votacion_id_fkey(*)").gt("mes", mes).order("mes").limit(1).maybeSingle<Votacion>(),
    sb.from("fotos_portada").select("posicion, url").returns<FotoPortada[]>(),
  ]);
  for (const r of [libro, actividades, leidos, magazine, votacion, fotos]) if (r.error) throw r.error;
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
    fotos: Object.fromEntries((fotos.data ?? []).map((f) => [f.posicion, f])) as Partial<Record<1 | 2, FotoPortada>>,
    votacion: v && v.candidatas.length > 0 ? v : null,
    resultados,
    votacionCerrada: !!v && new Date(v.cierra_at).getTime() <= Date.now(),
  };
}

const CAMPOS_REVISTA = "id, numero, titulo, enlace, portada_url, paginas, aviso_enviado_at, created_at";

/** Todos los números de la revista, del más nuevo al más antiguo (hemeroteca). */
export async function revistas() {
  const { data, error } = await supabasePublico().from("magazines").select(CAMPOS_REVISTA).order("numero", { ascending: false }).returns<Magazine[]>();
  if (error) throw error;
  return data ?? [];
}

/** Un número concreto de la revista, o null si no existe. */
export async function revista(numero: number) {
  if (!Number.isInteger(numero) || numero < 1) return null;
  const { data, error } = await supabasePublico().from("magazines").select(CAMPOS_REVISTA).eq("numero", numero).maybeSingle<Magazine>();
  if (error) throw error;
  return data;
}

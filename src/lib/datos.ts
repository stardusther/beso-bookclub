import "server-only";
import { supabasePublico } from "./supabase/server";
import { mesActual } from "./fechas";
import type { ActividadPublica, Libro, Magazine } from "./tipos";

/** Todo lo que necesita la portada, en paralelo. */
export async function datosPortada() {
  const sb = supabasePublico();
  const mes = mesActual();
  const ahora = new Date().toISOString();
  const [libro, actividades, leidos, magazine] = await Promise.all([
    sb.from("libros").select("*").eq("mes", mes).maybeSingle<Libro>(),
    sb.from("actividades_publicas").select("*").gte("inicio", ahora).order("inicio").returns<ActividadPublica[]>(),
    sb.from("libros").select("id, mes, titulo, autora, portada_url").lt("mes", mes).order("mes", { ascending: false }).limit(24),
    sb.from("magazines").select("*").order("numero", { ascending: false }).limit(1).maybeSingle<Magazine>(),
  ]);
  for (const r of [libro, actividades, leidos, magazine]) if (r.error) throw r.error;
  return {
    mes,
    libro: libro.data,
    actividades: (actividades.data ?? []).map((a) => ({ ...a, precio: Number(a.precio) })),
    leidos: (leidos.data ?? []) as Pick<Libro, "id" | "mes" | "titulo" | "autora" | "portada_url">[],
    magazine: magazine.data,
  };
}

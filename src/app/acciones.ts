"use server";

import { z } from "zod";
import { supabasePublico, supabaseSistema } from "@/lib/supabase/server";
import { enviarEmail } from "@/lib/email";
import { emailBienvenida, emailConfirmada, emailEspera, type ActividadEmail } from "@/lib/plantillas";
import type { EstadoInscripcion, Recuento } from "@/lib/tipos";

export type ResultadoInscripcion =
  | { ok: true; estado: EstadoInscripcion; yaEstaba: boolean; nombre: string }
  | { ok: false; error: string };

const esquemaInscripcion = z.object({
  actividad: z.guid(),
  nombre: z.string().trim().min(1, "Escribe tu nombre").max(120),
  email: z.email("Revisa el email").max(200),
  privacidad: z.literal("on", { error: "Tienes que aceptar la política de privacidad" }),
  web: z.string().max(0).optional(), // trampa para bots: el campo está oculto
});

const MENSAJES: Record<string, string> = {
  actividad_completa: "Lo sentimos, se acaban de agotar las plazas.",
  actividad_pasada: "Esta actividad ya ha pasado.",
  actividad_no_encontrada: "No encontramos esta actividad.",
};

export async function inscribirse(_: unknown, form: FormData): Promise<ResultadoInscripcion> {
  const p = esquemaInscripcion.safeParse(Object.fromEntries(form));
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const { actividad, nombre, email } = p.data;

  const { data, error } = await supabasePublico()
    .rpc("inscribirse", { p_actividad: actividad, p_nombre: nombre, p_email: email })
    .single<{ estado: EstadoInscripcion; token: string; ya_estaba: boolean }>();
  if (error || !data) {
    const clave = Object.keys(MENSAJES).find((k) => error?.message.includes(k));
    if (!clave) console.error("[inscribirse]", error);
    return { ok: false, error: clave ? MENSAJES[clave] : "Algo ha fallado. Prueba otra vez en un momento." };
  }

  if (!data.ya_estaba) {
    const { data: a } = await supabaseSistema()
      .from("actividades").select("id, titulo, inicio, fin, lugar, precio, precio_voluntad, nota, fecha_por_concretar").eq("id", actividad).single<ActividadEmail>();
    if (a) {
      const e = data.estado === "confirmada" ? emailConfirmada(nombre, a, data.token) : emailEspera(nombre, a, data.token);
      await enviarEmail({ para: { email, nombre }, ...e });
    }
  }
  return { ok: true, estado: data.estado, yaEstaba: data.ya_estaba, nombre };
}

const esquemaClub = z.object({
  nombre: z.string().trim().min(1, "Escribe tu nombre").max(120),
  email: z.email("Revisa el email").max(200),
  instagram: z.string().trim().regex(/^@?[A-Za-z0-9._]{1,30}$/, "Revisa tu usuario de Instagram"),
  agenda: z.string().optional(),
  privacidad: z.literal("on", { error: "Tienes que aceptar la política de privacidad" }),
  web: z.string().max(0).optional(),
});

export type ResultadoClub = { ok: true; nombre: string } | { ok: false; error: string };

export async function unirseClub(_: unknown, form: FormData): Promise<ResultadoClub> {
  const p = esquemaClub.safeParse(Object.fromEntries(form));
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const { nombre, email, instagram, agenda } = p.data;
  const { data: nueva, error } = await supabasePublico().rpc("unirse_club", {
    p_nombre: nombre, p_email: email, p_instagram: instagram, p_quiere_agenda: agenda === "on",
  });
  if (error) {
    console.error("[unirseClub]", error);
    return { ok: false, error: "Algo ha fallado. Prueba otra vez en un momento." };
  }
  if (nueva) await enviarEmail({ para: { email, nombre }, ...emailBienvenida(nombre) });
  return { ok: true, nombre };
}

// ---------------------------------------------------------------- Votación del libro
export type ResultadoVoto = { ok: true; recuento: Recuento; elegida: string } | { ok: false; error: string };

const esquemaVoto = z.object({
  candidata: z.guid({ error: "Elige un libro tocando su portada" }),
  email: z.email("Revisa el email").max(200),
  privacidad: z.literal("on", { error: "Tienes que aceptar la política de privacidad" }),
  web: z.string().max(0).optional(), // trampa para bots
});

export async function votar(_: unknown, form: FormData): Promise<ResultadoVoto> {
  const p = esquemaVoto.safeParse(Object.fromEntries(form));
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const { data, error } = await supabasePublico().rpc("votar", { p_candidata: p.data.candidata, p_email: p.data.email });
  if (error) {
    if (error.message.includes("votacion_cerrada")) return { ok: false, error: "La votación ya se ha cerrado. ¡Gracias por querer votar!" };
    console.error("[votar]", error);
    return { ok: false, error: "Algo ha fallado. Prueba otra vez en un momento." };
  }
  const recuento = Object.fromEntries(((data ?? []) as { candidata_id: string; votos: number }[]).map((r) => [r.candidata_id, r.votos]));
  return { ok: true, recuento, elegida: p.data.candidata };
}

// ---------------------------------------------------------------- Revista
/** Suma una lectura (al abrir el lector) o una descarga (al pulsar «Descargar PDF»). Anónimo. */
export async function contarMagazine(numero: number, tipo: "lectura" | "descarga") {
  if (!Number.isInteger(numero) || numero < 1 || (tipo !== "lectura" && tipo !== "descarga")) return;
  const { error } = await supabasePublico().rpc("contar_magazine", { p_numero: numero, p_tipo: tipo });
  if (error) console.error(error);
}

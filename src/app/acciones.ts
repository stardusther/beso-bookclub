"use server";

import { z } from "zod";
import { supabasePublico, supabaseSistema } from "@/lib/supabase/server";
import { enviarEmail } from "@/lib/email";
import { emailBienvenida, emailConfirmada, emailEspera, emailYaEresDeBeso, type ActividadEmail } from "@/lib/plantillas";
import type { EstadoInscripcion, Recuento } from "@/lib/tipos";

export type ResultadoInscripcion =
  | { ok: true; estado: EstadoInscripcion; nombre: string }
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

  // Solo el servidor puede apuntar a alguien: la función devuelve el token de cancelación.
  const sb = supabaseSistema();
  const { data, error } = await sb
    .rpc("inscribirse", { p_actividad: actividad, p_nombre: nombre, p_email: email })
    .single<{ estado: EstadoInscripcion; token: string; ya_estaba: boolean }>();
  if (error || !data) {
    const clave = Object.keys(MENSAJES).find((k) => error?.message.includes(k));
    if (!clave) console.error("[inscribirse]", error);
    return { ok: false, error: clave ? MENSAJES[clave] : "Algo ha fallado. Prueba otra vez en un momento." };
  }

  const { data: a } = await sb.from("actividades")
    .select("id, titulo, inicio, fin, lugar, precio, precio_voluntad, nota, fecha_por_concretar, aforo, lista_espera")
    .eq("id", actividad).single<ActividadEmail & { aforo: number; lista_espera: boolean }>();

  if (!data.ya_estaba) {
    if (a) await enviarEmail({ para: { email, nombre }, ...emailInscripcion(nombre, data.estado, a, data.token) });
    return { ok: true, estado: data.estado, nombre };
  }

  // Ese correo ya estaba apuntado. No lo decimos en pantalla: cualquiera podría escribir un
  // correo ajeno para saber si esa persona viene. Se lo recordamos a su correo (con su nombre
  // de verdad) y en pantalla contestamos lo mismo que a alguien que se apunta por primera vez.
  const { data: suya } = await sb.from("inscripciones").select("nombre").eq("token", data.token).single();
  if (a && suya) await enviarEmail({ para: { email, nombre: suya.nombre }, ...emailInscripcion(suya.nombre, data.estado, a, data.token) });

  const { count: ocupadas } = await sb.from("inscripciones")
    .select("id", { count: "exact", head: true }).eq("actividad_id", actividad).eq("estado", "confirmada");
  const hayPlaza = !!a && (ocupadas ?? 0) < a.aforo;
  if (!hayPlaza && !a?.lista_espera) return { ok: false, error: MENSAJES.actividad_completa };
  return { ok: true, estado: hayPlaza ? "confirmada" : "espera", nombre };
}

const emailInscripcion = (nombre: string, estado: EstadoInscripcion, a: ActividadEmail, token: string) =>
  estado === "confirmada" ? emailConfirmada(nombre, a, token) : emailEspera(nombre, a, token);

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
  // Solo desde el servidor. Si el correo ya es miembro, la función no cambia nada.
  const { data: nueva, error } = await supabaseSistema().rpc("unirse_club", {
    p_nombre: nombre, p_email: email, p_instagram: instagram, p_quiere_agenda: agenda === "on",
  });
  if (error) {
    console.error("[unirseClub]", error);
    return { ok: false, error: "Algo ha fallado. Prueba otra vez en un momento." };
  }
  if (nueva) {
    await enviarEmail({ para: { email, nombre }, ...emailBienvenida(nombre) });
  } else {
    // Ya era miembro: en pantalla, lo mismo que a alguien nueva (para no desvelar quién está);
    // a su correo, un aviso con su nombre de verdad.
    const { data: miembro } = await supabaseSistema().from("miembros").select("nombre").eq("email", email.toLowerCase()).single();
    if (miembro) await enviarEmail({ para: { email, nombre: miembro.nombre }, ...emailYaEresDeBeso(miembro.nombre) });
  }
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

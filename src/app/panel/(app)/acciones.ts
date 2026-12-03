"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { organizadora } from "@/lib/panel";
import { supabaseServidor } from "@/lib/supabase/server";
import { avisarPromovidas } from "@/lib/avisos";
import { enviarEmail, enviarVarios } from "@/lib/email";
import { FECHA_POR_CONCRETAR, isoDesdeLocal, mesAnio, mesActual } from "@/lib/fechas";
import { emailAgenda, emailMensaje, type ActividadEmail } from "@/lib/plantillas";
import type { Tienda } from "@/lib/tipos";

export type Estado = { error?: string } | null;

const volver = (ruta: string, msg: string): never => {
  revalidatePath("/", "layout");
  redirect(`${ruta}${ruta.includes("?") ? "&" : "?"}ok=${encodeURIComponent(msg)}`);
};
const texto = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const opcional = (f: FormData, k: string) => texto(f, k) || null;
const marcado = (f: FormData, k: string) => f.get(k) === "on";

async function subirImagen(sb: SupabaseClient, f: FormData, campo: string, carpeta: string): Promise<string | null | undefined> {
  if (marcado(f, `${campo}_quitar`)) return null;
  const file = f.get(campo);
  if (!(file instanceof File) || file.size === 0) return undefined; // sin cambios
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("La imagen tiene que ser JPG, PNG o WebP.");
  if (file.size > 4 * 1024 * 1024) throw new Error("La imagen pesa demasiado (máximo 4 MB).");
  const ext = file.type.split("/")[1].replace("jpeg", "jpg");
  const ruta = `${carpeta}/${crypto.randomUUID()}.${ext}`;
  const { error } = await sb.storage.from("imagenes").upload(ruta, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) throw new Error("No se pudo subir la imagen.");
  return sb.storage.from("imagenes").getPublicUrl(ruta).data.publicUrl;
}

export async function salir() {
  const sb = await supabaseServidor();
  await sb.auth.signOut();
  redirect("/panel/entrar");
}

// ---------------------------------------------------------------- Libro del mes
const esquemaLibro = z.object({
  mes: z.string().regex(/^\d{4}-\d{2}$/, "Elige el mes"),
  titulo: z.string().min(1, "Falta el título").max(200),
  autora: z.string().min(1, "Falta la autora o autor").max(200),
  paginas: z.coerce.number().int("Las páginas tienen que ser un número").min(1, "¿Cuántas páginas tiene?").max(5000),
});

export async function guardarLibro(_: Estado, f: FormData): Promise<Estado> {
  const { sb } = await organizadora();
  const p = esquemaLibro.safeParse({ mes: texto(f, "mes"), titulo: texto(f, "titulo"), autora: texto(f, "autora"), paginas: texto(f, "paginas") });
  if (!p.success) return { error: p.error.issues[0].message };
  let tiendas: Tienda[] = [];
  try {
    tiendas = (JSON.parse(texto(f, "tiendas") || "[]") as Tienda[])
      .map((t) => ({ nombre: t.nombre?.trim(), nota: t.nota?.trim() || undefined, url: t.url?.trim() || undefined }))
      .filter((t) => t.nombre);
  } catch { /* se queda vacío */ }
  let portada: string | null | undefined;
  try { portada = await subirImagen(sb, f, "portada", "libros"); } catch (e) { return { error: (e as Error).message }; }
  const fila = {
    mes: `${p.data.mes}-01`,
    titulo: p.data.titulo,
    autora: p.data.autora,
    paginas: p.data.paginas,
    sinopsis: opcional(f, "sinopsis"),
    etiquetas: texto(f, "etiquetas").split(",").map((s) => s.trim()).filter(Boolean),
    donde_comprar: tiendas,
    enlace_comentarios: opcional(f, "enlace_comentarios"),
    actividad_final_id: opcional(f, "actividad_final_id"),
    ...(portada !== undefined ? { portada_url: portada } : {}),
  };
  const { error } = await sb.from("libros").upsert(fila, { onConflict: "mes" });
  if (error) { console.error(error); return { error: "No se pudo guardar. Prueba otra vez." }; }
  volver(`/panel/libro?mes=${p.data.mes}`, "Libro guardado y publicado en la web");
  return null;
}

// ---------------------------------------------------------------- Actividades
const esquemaActividad = z.object({
  titulo: z.string().min(1, "Falta el título").max(200),
  tipo: z.enum(["lectura", "especial", "taller"]),
  fecha: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/),
  hora_inicio: z.string().regex(/^(\d{2}:\d{2})?$/),
  hora_fin: z.string().regex(/^(\d{2}:\d{2})?$/),
  lugar: z.string().min(1, "¿Dónde es?").max(300),
  aforo: z.coerce.number().int().min(1, "El aforo tiene que ser al menos 1").max(10000),
  precio: z.coerce.number().min(0, "El precio no puede ser negativo").max(1000),
});

export async function guardarActividad(_: Estado, f: FormData): Promise<Estado> {
  const { sb } = await organizadora();
  const id = opcional(f, "id");
  const p = esquemaActividad.safeParse({
    titulo: texto(f, "titulo"), tipo: texto(f, "tipo"), fecha: texto(f, "fecha"),
    hora_inicio: texto(f, "hora_inicio"), hora_fin: texto(f, "hora_fin"), lugar: texto(f, "lugar"),
    aforo: texto(f, "aforo"), precio: texto(f, "precio").replace(",", ".") || "0",
  });
  if (!p.success) return { error: p.error.issues[0].message };
  const d = p.data;
  const porConcretar = marcado(f, "fecha_por_concretar");
  if (!porConcretar && !d.fecha) return { error: "Elige la fecha (o marca «Fecha por concretar»)" };
  if (!porConcretar && !d.hora_inicio) return { error: "Pon la hora de inicio" };
  const inicio = porConcretar ? FECHA_POR_CONCRETAR : isoDesdeLocal(d.fecha, d.hora_inicio);
  const fin = !porConcretar && d.hora_fin ? isoDesdeLocal(d.fecha, d.hora_fin) : null;
  if (fin && fin <= inicio) return { error: "La hora de fin tiene que ser después de la de inicio." };
  const enlaceUrl = opcional(f, "enlace_url");
  if (enlaceUrl && !/^https?:\/\//.test(enlaceUrl)) return { error: "El enlace del botón tiene que empezar por https://" };
  let imagen: string | null | undefined;
  try { imagen = await subirImagen(sb, f, "imagen", "actividades"); } catch (e) { return { error: (e as Error).message }; }
  const fila = {
    titulo: d.titulo, tipo: d.tipo, etiqueta: opcional(f, "etiqueta"), inicio, fin, lugar: d.lugar,
    lugar_url: opcional(f, "lugar_url"), nota: opcional(f, "nota"), aforo: d.aforo, precio: d.precio,
    descripcion: opcional(f, "descripcion"), fecha_por_concretar: porConcretar, precio_voluntad: marcado(f, "precio_voluntad"),
    enlace_texto: opcional(f, "enlace_texto"), enlace_url: enlaceUrl,
    lista_espera: marcado(f, "lista_espera"), recordatorio: marcado(f, "recordatorio"), publicada: marcado(f, "publicada"),
    ...(imagen !== undefined ? { imagen_url: imagen } : {}),
  };
  const res = id ? await sb.from("actividades").update(fila).eq("id", id).select("id").single() : await sb.from("actividades").insert(fila).select("id").single();
  if (res.error) { console.error(res.error); return { error: "No se pudo guardar. Prueba otra vez." }; }
  if (id) {
    // Si se ha subido el aforo, entran las primeras de la lista de espera.
    const { data } = await sb.rpc("org_promover_espera", { p_actividad: id });
    await avisarPromovidas((data ?? []).map((r: { promovida_id: string }) => r.promovida_id));
  }
  volver("/panel/actividades", id ? "Actividad actualizada" : "Actividad publicada en la web");
  return null;
}

export async function borrarActividad(f: FormData) {
  const { sb } = await organizadora();
  await sb.from("actividades").delete().eq("id", texto(f, "id"));
  volver("/panel/actividades", "Actividad borrada");
}

// ---------------------------------------------------------------- Inscritas
export async function quitarInscripcion(f: FormData) {
  const { sb } = await organizadora();
  const id = texto(f, "id");
  const { data: ins } = await sb.from("inscripciones").update({ estado: "cancelada", updated_at: new Date().toISOString() }).eq("id", id).select("actividad_id").single();
  if (ins) {
    const { data } = await sb.rpc("org_promover_espera", { p_actividad: ins.actividad_id });
    await avisarPromovidas((data ?? []).map((r: { promovida_id: string }) => r.promovida_id));
  }
  volver(`/panel/inscritas?actividad=${ins?.actividad_id ?? ""}`, "Plaza liberada; si había lista de espera, ya se ha avisado a la siguiente");
}

export async function darPlaza(f: FormData) {
  const { sb } = await organizadora();
  const id = texto(f, "id");
  const { data: ins } = await sb.from("inscripciones").update({ estado: "confirmada", updated_at: new Date().toISOString() }).eq("id", id).select("id, actividad_id").single();
  if (ins) await avisarPromovidas([ins.id]);
  volver(`/panel/inscritas?actividad=${ins?.actividad_id ?? ""}`, "Plaza dada; le hemos avisado por email");
}

export async function escribirInscritas(_: Estado, f: FormData): Promise<Estado> {
  const { sb } = await organizadora();
  const actividad = texto(f, "actividad");
  const para = texto(f, "para");
  const asunto = texto(f, "asunto");
  const mensaje = texto(f, "mensaje");
  if (!asunto || !mensaje) return { error: "Escribe el asunto y el mensaje." };
  const estados = para === "espera" ? ["espera"] : para === "todas" ? ["confirmada", "espera"] : ["confirmada"];
  const [{ data: a }, { data: lista }] = await Promise.all([
    sb.from("actividades").select("id, titulo, inicio, fin, lugar, precio, precio_voluntad, nota, fecha_por_concretar").eq("id", actividad).single<ActividadEmail>(),
    sb.from("inscripciones").select("nombre, email").eq("actividad_id", actividad).in("estado", estados),
  ]);
  if (!a || !lista?.length) return { error: "No hay nadie a quien escribir con ese filtro." };
  const n = await enviarVarios(lista.map((i) => ({ para: { email: i.email, nombre: i.nombre }, ...emailMensaje(i.nombre, asunto, mensaje, a) })));
  volver(`/panel/inscritas?actividad=${actividad}`, `Email enviado a ${n} ${n === 1 ? "persona" : "personas"}`);
  return null;
}

// ---------------------------------------------------------------- Miembros
export async function marcarAnadida(f: FormData) {
  const { sb } = await organizadora();
  await sb.from("miembros").update({ anadida_grupo: texto(f, "valor") === "1" }).eq("id", texto(f, "id"));
  revalidatePath("/panel/miembros");
}

export async function borrarMiembro(f: FormData) {
  const { sb } = await organizadora();
  await sb.from("miembros").delete().eq("id", texto(f, "id"));
  volver("/panel/miembros", "Persona borrada del club");
}

// ---------------------------------------------------------------- Agenda
export async function enviarAgenda(_: Estado, f: FormData): Promise<Estado> {
  const { sb, email } = await organizadora();
  const prueba = texto(f, "modo") === "prueba";
  const mensaje = texto(f, "mensaje");
  const mes = mesActual();
  const [{ data: libro }, { data: acts }] = await Promise.all([
    sb.from("libros").select("titulo, autora").eq("mes", mes).maybeSingle(),
    sb.from("actividades").select("id, titulo, inicio, fin, lugar, precio, precio_voluntad, nota, fecha_por_concretar").eq("publicada", true).gte("inicio", new Date().toISOString()).order("inicio").limit(10),
  ]);
  const datos = { mesTexto: mesAnio(mes + "T12:00:00Z").split(" ")[0].toLowerCase(), mensaje, libro, actividades: (acts ?? []) as ActividadEmail[] };
  if (prueba) {
    await enviarEmail({ para: { email }, ...emailAgenda("organizadora", datos, "00000000-0000-0000-0000-000000000000") });
    volver("/panel/agenda", `Prueba enviada a ${email}`);
  }
  const { data: miembros } = await sb.from("miembros").select("nombre, email, token").eq("quiere_agenda", true);
  if (!miembros?.length) return { error: "Todavía no hay miembros que hayan pedido la agenda." };
  const n = await enviarVarios(miembros.map((m) => ({ para: { email: m.email, nombre: m.nombre }, ...emailAgenda(m.nombre, datos, m.token) })));
  volver("/panel/agenda", `Agenda enviada a ${n} de ${miembros.length} miembros`);
  return null;
}

// ---------------------------------------------------------------- Magazine
export async function guardarMagazine(_: Estado, f: FormData): Promise<Estado> {
  const { sb } = await organizadora();
  const numero = Number(texto(f, "numero"));
  const titulo = texto(f, "titulo");
  const enlace = texto(f, "enlace");
  if (!Number.isInteger(numero) || numero < 1) return { error: "El número tiene que ser 1, 2, 3…" };
  if (!titulo) return { error: "Falta el título del número" };
  if (!/^https?:\/\//.test(enlace)) return { error: "El enlace tiene que empezar por https://" };
  let portada: string | null | undefined;
  try { portada = await subirImagen(sb, f, "portada", "magazine"); } catch (e) { return { error: (e as Error).message }; }
  const { error } = await sb.from("magazines").upsert({ numero, titulo, enlace, ...(portada !== undefined ? { portada_url: portada } : {}) }, { onConflict: "numero" });
  if (error) { console.error(error); return { error: "No se pudo guardar." }; }
  volver("/panel/magazine", "Magazine actualizada en la web");
  return null;
}

// ---------------------------------------------------------------- Organizadoras
export async function anadirOrganizadora(_: Estado, f: FormData): Promise<Estado> {
  const { sb } = await organizadora();
  const p = z.object({ email: z.email("Revisa el email"), nombre: z.string().min(1, "Falta el nombre") })
    .safeParse({ email: texto(f, "email").toLowerCase(), nombre: texto(f, "nombre") });
  if (!p.success) return { error: p.error.issues[0].message };
  const { error } = await sb.from("organizadoras").insert(p.data);
  if (error) return { error: error.code === "23505" ? "Ese email ya es organizadora." : "No se pudo añadir." };
  volver("/panel/organizadoras", `${p.data.nombre} ya puede entrar al panel con su email`);
  return null;
}

export async function quitarOrganizadora(f: FormData) {
  const { sb, email } = await organizadora();
  const quien = texto(f, "email");
  if (quien.toLowerCase() === email.toLowerCase()) volver("/panel/organizadoras", "No puedes quitar tu propio acceso");
  await sb.from("organizadoras").delete().eq("email", quien);
  volver("/panel/organizadoras", "Organizadora quitada");
}

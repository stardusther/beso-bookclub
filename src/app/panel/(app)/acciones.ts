"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { organizadora } from "@/lib/panel";
import { supabaseServidor } from "@/lib/supabase/server";
import { avisarPromovidas } from "@/lib/avisos";
import { enviarEmail, enviarVarios } from "@/lib/email";
import { encolar, estadoEnvio, procesarCola } from "@/lib/cola";
import { FECHA_POR_CONCRETAR, isoDesdeLocal, mesAnio, mesActual } from "@/lib/fechas";
import { emailAgenda, emailMagazine, emailMensaje, type ActividadEmail } from "@/lib/plantillas";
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

  // Una agenda por mes: se apunta antes de enviar. Si ya estaba apuntada (otro clic u otra
  // organizadora a la vez), la clave primaria lo impide y no se manda repetida.
  const { error: yaEnviada } = await sb.from("agendas_enviadas").insert({ mes, enviada_por: email });
  if (yaEnviada) return { error: yaEnviada.code === "23505" ? "La agenda de este mes ya se ha enviado." : "No se pudo enviar. Prueba otra vez." };

  // Va por la cola: hoy sale lo que quepa en el límite diario y el resto, los días siguientes.
  const emails = miembros.map((m) => ({ para: { email: m.email, nombre: m.nombre }, ...emailAgenda(m.nombre, datos, m.token) }));
  const envio = await encolar(`Agenda de ${datos.mesTexto}`, email, emails);
  await sb.from("agendas_enviadas").update({ destinatarias: emails.length, envio_id: envio }).eq("mes", mes);
  await procesarCola();
  volver("/panel/agenda", await resumenEnvio("Agenda", envio));
  return null;
}

/** El mensaje que ve la organizadora al mandar un envío grande. */
async function resumenEnvio(que: string, envio: string) {
  const e = await estadoEnvio(envio);
  if (!e) return `${que} en marcha`;
  if (e.pendientes === 0) return `${que} enviada a ${e.enviados} miembros`;
  return `${que}: ${e.enviados} enviados ya. Los otros ${e.pendientes} salen los próximos días a las 10:00, por el límite diario de emails`;
}

// ---------------------------------------------------------------- Magazine
/** Ruta dentro del bucket `imagenes` a partir de su URL pública (null si no es nuestra). */
const rutaImagen = (u: string) => u.match(/\/storage\/v1\/object\/public\/imagenes\/(.+)$/)?.[1] ?? null;

/** Lista de URLs de páginas que manda el formulario: solo imágenes de la revista de nuestro bucket. */
function leerPaginas(f: FormData): string[] | null {
  const crudo = texto(f, "paginas");
  if (!crudo) return null;
  let datos: unknown;
  try { datos = JSON.parse(crudo); } catch { throw new Error("Las páginas no son válidas. Vuelve a elegir el PDF."); }
  const lista = z.array(z.string().max(500)).max(200).safeParse(datos);
  if (!lista.success || lista.data.length === 0 || !lista.data.every((u) => rutaImagen(u)?.startsWith("magazine/"))) throw new Error("Las páginas no son válidas. Vuelve a elegir el PDF.");
  return lista.data;
}

export async function guardarMagazine(_: Estado, f: FormData): Promise<Estado> {
  const { sb } = await organizadora();
  const numero = Number(texto(f, "numero"));
  const titulo = texto(f, "titulo");
  const enlace = texto(f, "enlace");
  if (!Number.isInteger(numero) || numero < 1) return { error: "El número tiene que ser 1, 2, 3…" };
  if (!titulo) return { error: "Falta el título del número" };
  if (!/^https?:\/\//.test(enlace)) return { error: "El enlace tiene que empezar por https://" };
  let portada: string | null | undefined;
  let paginas: string[] | null;
  try {
    portada = await subirImagen(sb, f, "portada", "magazine");
    paginas = marcado(f, "paginas_quitar") ? [] : leerPaginas(f);
  } catch (e) { return { error: (e as Error).message }; }

  const { data: antes } = await sb.from("magazines").select("portada_url, paginas").eq("numero", numero).maybeSingle<{ portada_url: string | null; paginas: string[] }>();
  // Sin portada propia, la portada es la primera página del PDF.
  const portadaAntes = antes?.portada_url ?? null;
  const portadaEraPagina = !!portadaAntes && (antes?.paginas ?? []).includes(portadaAntes);
  if (portada === undefined && paginas !== null && (!portadaAntes || portadaEraPagina)) portada = paginas[0] ?? null;

  const { error } = await sb.from("magazines").upsert({
    numero, titulo, enlace,
    ...(portada !== undefined ? { portada_url: portada } : {}),
    ...(paginas !== null ? { paginas } : {}),
  }, { onConflict: "numero" });
  if (error) { console.error(error); return { error: "No se pudo guardar." }; }

  // Si se han cambiado las páginas, se borran las imágenes viejas para no llenar el almacenamiento.
  if (paginas !== null && antes?.paginas?.length) {
    const viejas = antes.paginas.filter((u) => !paginas.includes(u)).map(rutaImagen).filter((r): r is string => !!r);
    if (viejas.length) { const { error: e } = await sb.storage.from("imagenes").remove(viejas); if (e) console.error(e); }
  }
  volver(`/panel/magazine?numero=${numero}`, paginas?.length ? `Número ${numero} guardado con ${paginas.length} páginas` : "Magazine actualizada en la web");
  return null;
}

export async function avisarMagazine(_: Estado, f: FormData): Promise<Estado> {
  const { sb, email } = await organizadora();
  const numero = Number(texto(f, "numero"));
  const prueba = texto(f, "modo") === "prueba";
  const { data: m } = await sb.from("magazines").select("numero, titulo, portada_url, aviso_enviado_at").eq("numero", numero).maybeSingle<{ numero: number; titulo: string; portada_url: string | null; aviso_enviado_at: string | null }>();
  if (!m) return { error: "No encontramos ese número." };
  if (prueba) {
    await enviarEmail({ para: { email }, ...emailMagazine("organizadora", m, "00000000-0000-0000-0000-000000000000") });
    volver(`/panel/magazine?numero=${numero}`, `Prueba enviada a ${email}`);
  }
  if (m.aviso_enviado_at) return { error: "Este número ya se avisó por email." };
  const { data: miembros } = await sb.from("miembros").select("nombre, email, token").eq("quiere_agenda", true);
  if (!miembros?.length) return { error: "Todavía no hay miembros que hayan pedido los emails del club." };
  // Se marca antes de encolar: así no se puede avisar dos veces aunque se pulse otra vez.
  const { data: marcado } = await sb.from("magazines").update({ aviso_enviado_at: new Date().toISOString() })
    .eq("numero", numero).is("aviso_enviado_at", null).select("numero");
  if (!marcado?.length) return { error: "Este número ya se avisó por email." };

  // Va por la cola: hoy sale lo que quepa en el límite diario y el resto, los días siguientes.
  const emails = miembros.map((p) => ({ para: { email: p.email, nombre: p.nombre }, ...emailMagazine(p.nombre, m, p.token) }));
  const envio = await encolar(`BESO Magazine #${numero}`, email, emails);
  await sb.from("magazines").update({ aviso_envio_id: envio }).eq("numero", numero);
  await procesarCola();
  volver(`/panel/magazine?numero=${numero}`, await resumenEnvio("Aviso", envio));
  return null;
}

// ---------------------------------------------------------------- Fotos de la portada
export async function guardarFotosPortada(_: Estado, f: FormData): Promise<Estado> {
  const { sb } = await organizadora();
  // Una fila cada vez y solo si cambia: así la foto que no se toca se queda como estaba.
  for (const posicion of [1, 2] as const) {
    let url: string | null | undefined;
    try { url = await subirImagen(sb, f, `foto_${posicion}`, "portada"); } catch (e) { return { error: (e as Error).message }; }
    if (url === undefined) continue;
    const { error } = await sb.from("fotos_portada").upsert({ posicion, url, updated_at: new Date().toISOString() }, { onConflict: "posicion" });
    if (error) { console.error(error); return { error: "No se pudo guardar." }; }
  }
  volver("/panel/portada", "Fotos de la portada actualizadas en la web");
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

// ---------------------------------------------------------------- Votación del libro
const esquemaVotacion = z.object({
  mes: z.string().regex(/^\d{4}-\d{2}$/, "Elige el mes"),
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elige hasta qué día se puede votar"),
  hora: z.string().regex(/^\d{2}:\d{2}$/, "Pon la hora de cierre"),
});
const esquemaCandidata = z.object({
  id: z.guid().optional(),
  titulo: z.string().trim().min(1, "A una candidata le falta el título").max(200),
  autora: z.string().trim().min(1, "A una candidata le falta la autora o autor").max(200),
  paginas: z.coerce.number().int().min(1, "A una candidata le faltan las páginas").max(5000),
});

export async function guardarVotacion(_: Estado, f: FormData): Promise<Estado> {
  const { sb } = await organizadora();
  const id = opcional(f, "id");
  const p = esquemaVotacion.safeParse({ mes: texto(f, "mes"), fecha: texto(f, "fecha"), hora: texto(f, "hora") });
  if (!p.success) return { error: p.error.issues[0].message };
  const filas = f.getAll("c_titulo").map((_, i) => ({
    id: String(f.getAll("c_id")[i] ?? "") || undefined,
    titulo: String(f.getAll("c_titulo")[i] ?? ""),
    autora: String(f.getAll("c_autora")[i] ?? ""),
    paginas: String(f.getAll("c_paginas")[i] ?? ""),
    clave: String(f.getAll("c_clave")[i] ?? ""),
  })).filter((c) => c.titulo.trim() || c.autora.trim());
  if (filas.length < 2) return { error: "Pon al menos 2 libros candidatos." };
  if (filas.length > 5) return { error: "Como mucho 5 libros candidatos." };
  const candidatas = [];
  for (const c of filas) {
    const r = esquemaCandidata.safeParse(c);
    if (!r.success) return { error: r.error.issues[0].message };
    candidatas.push({ ...r.data, clave: c.clave });
  }

  const fila: { mes: string; cierra_at: string; cierre_revisado_at?: null } = {
    mes: `${p.data.mes}-01`,
    cierra_at: isoDesdeLocal(p.data.fecha, p.data.hora),
  };
  // Si el plazo acaba en el futuro (por ejemplo, porque se alarga tras un empate),
  // la votación se tiene que volver a cerrar sola cuando llegue esa fecha.
  if (new Date(fila.cierra_at) > new Date()) fila.cierre_revisado_at = null;
  const res = id ? await sb.from("votaciones").update(fila).eq("id", id).select("id").single()
    : await sb.from("votaciones").insert(fila).select("id").single();
  if (res.error) {
    if (res.error.code === "23505") return { error: "Ya hay una votación para ese mes." };
    console.error(res.error); return { error: "No se pudo guardar. Prueba otra vez." };
  }
  const votacionId = res.data.id as string;

  // Las candidatas que ya no están se borran (con sus votos).
  const quedan = candidatas.flatMap((c) => (c.id ? [c.id] : []));
  let borrar = sb.from("candidatas").delete().eq("votacion_id", votacionId);
  if (quedan.length) borrar = borrar.not("id", "in", `(${quedan.join(",")})`);
  await borrar;

  for (const [orden, c] of candidatas.entries()) {
    let portada: string | null | undefined;
    try { portada = await subirImagen(sb, f, `portada_${c.clave}`, "candidatas"); } catch (e) { return { error: (e as Error).message }; }
    const datos = { votacion_id: votacionId, titulo: c.titulo, autora: c.autora, paginas: c.paginas, orden, ...(portada !== undefined ? { portada_url: portada } : {}) };
    const r = c.id ? await sb.from("candidatas").update(datos).eq("id", c.id) : await sb.from("candidatas").insert(datos);
    if (r.error) { console.error(r.error); return { error: "No se pudo guardar una candidata. Prueba otra vez." }; }
  }
  volver(`/panel/votacion?id=${votacionId}`, id ? "Votación actualizada" : "Votación publicada en la web");
  return null;
}

/** Anuncia la ganadora y la pone como libro de ese mes (con su portada y páginas). */
export async function anunciarGanadora(f: FormData) {
  const { sb } = await organizadora();
  const candidataId = texto(f, "candidata");
  const { data: c } = await sb.from("candidatas").select("*, votaciones!candidatas_votacion_id_fkey(id, mes)").eq("id", candidataId).single();
  if (!c) volver("/panel/votacion", "No encontramos esa candidata");
  const votacion = c.votaciones as { id: string; mes: string };
  await sb.from("votaciones").update({ ganadora_id: c.id }).eq("id", votacion.id);
  const { data: libro } = await sb.from("libros").select("id").eq("mes", votacion.mes).maybeSingle();
  const datosLibro = { titulo: c.titulo, autora: c.autora, paginas: c.paginas, ...(c.portada_url ? { portada_url: c.portada_url } : {}) };
  if (libro) await sb.from("libros").update(datosLibro).eq("id", libro.id);
  else await sb.from("libros").insert({ mes: votacion.mes, ...datosLibro });
  volver(`/panel/votacion?id=${votacion.id}`, `¡«${c.titulo}» es el libro de ${mesAnio(votacion.mes + "T12:00:00Z")}!`);
}

export async function quitarGanadora(f: FormData) {
  const { sb } = await organizadora();
  const id = texto(f, "id");
  await sb.from("votaciones").update({ ganadora_id: null }).eq("id", id);
  volver(`/panel/votacion?id=${id}`, "Ganadora quitada: la votación vuelve a estar como antes");
}

export async function borrarVotacion(f: FormData) {
  const { sb } = await organizadora();
  await sb.from("votaciones").delete().eq("id", texto(f, "id"));
  volver("/panel/votacion", "Votación borrada");
}

export async function borrarVoto(f: FormData) {
  const { sb } = await organizadora();
  await sb.from("votos").delete().eq("id", texto(f, "voto"));
  volver(`/panel/votacion?id=${texto(f, "votacion")}`, "Voto borrado");
}

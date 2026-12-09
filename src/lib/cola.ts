import "server-only";
import { supabaseSistema } from "./supabase/server";
import { enviarEmail, type Email } from "./email";
import { cuantosCabenHoy } from "./cupo";

/**
 * Envíos grandes (agenda, aviso de la revista) repartidos en varios días.
 *
 * Brevo gratis deja unos 300 emails al día. `encolar()` guarda un email por destinataria y
 * `procesarCola()` manda los que caben hoy. Lo que no cabe se queda en la cola y sale los
 * días siguientes con el aviso diario de las 10:00 (`/api/cron/recordatorios`).
 */

/** Lo que dice cómo ha ido: cuántos han salido ahora y cuántos quedan para otro día. */
export type ResultadoCola = { enviados: number; pendientes: number };

/** Mete un envío grande en la cola y devuelve su id (para enseñar cómo va en el panel). */
export async function encolar(titulo: string, creadoPor: string, emails: Email[]): Promise<string> {
  const sb = supabaseSistema();
  const { data: envio, error } = await sb.from("envios").insert({ titulo, creado_por: creadoPor }).select("id").single();
  if (error) throw error;

  const filas = emails.map((e) => ({ envio_id: envio.id, email: e.para.email, nombre: e.para.nombre ?? null, asunto: e.asunto, html: e.html }));
  for (let i = 0; i < filas.length; i += 200) {
    const { error: e } = await sb.from("cola_emails").insert(filas.slice(i, i + 200));
    if (e) throw e;
  }
  return envio.id;
}

/** Manda los emails de la cola que caben hoy, de cinco en cinco. */
export async function procesarCola(): Promise<ResultadoCola> {
  const sb = supabaseSistema();
  const hoy = await enviadosHoy();
  const { data: tomados, error } = await sb.rpc("tomar_cola", { p_max: cuantosCabenHoy(hoy) });
  if (error) {
    console.error("[cola]", error.message);
    return { enviados: 0, pendientes: await pendientes() };
  }

  const lista = ((tomados ?? []) as FilaCola[]).sort((a, b) => a.id - b.id);
  const salieron: number[] = [];
  const fallaron: FilaCola[] = [];
  for (let i = 0; i < lista.length; i += 5) {
    const tanda = lista.slice(i, i + 5);
    const ok = await Promise.all(tanda.map((f) => enviarEmail({ para: { email: f.email, nombre: f.nombre ?? undefined }, asunto: f.asunto, html: f.html ?? "" })));
    tanda.forEach((f, k) => {
      if (ok[k]) salieron.push(f.id);
      else fallaron.push(f);
    });
  }

  // Enviados: se marca la hora y se borra el contenido, que ya no hace falta.
  if (salieron.length) await sb.from("cola_emails").update({ enviado_at: new Date().toISOString(), html: null }).in("id", salieron);
  // Fallidos: vuelven a la cola para otro intento; al tercero se dan por perdidos.
  for (const f of fallaron) await sb.from("cola_emails").update({ tomado_at: null, fallido: f.intentos >= 3 }).eq("id", f.id);

  return { enviados: salieron.length, pendientes: await pendientes() };
}

/** Cómo va un envío: cuántos emails tiene, cuántos han salido y cuántos faltan. */
export type EstadoEnvio = { total: number; enviados: number; pendientes: number; fallidos: number };

export async function estadoEnvio(id: string): Promise<EstadoEnvio | null> {
  const { data } = await supabaseSistema().from("envios_resumen").select("total, enviados, pendientes, fallidos").eq("id", id).maybeSingle();
  return data;
}

type FilaCola = { id: number; email: string; nombre: string | null; asunto: string; html: string | null; intentos: number };

/** Emails que han salido hoy (todos, no solo los de la cola). */
export async function enviadosHoy(): Promise<number> {
  const dia = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date()); // AAAA-MM-DD
  const { data } = await supabaseSistema().from("emails_por_dia").select("enviados").eq("dia", dia).maybeSingle();
  return data?.enviados ?? 0;
}

async function pendientes(): Promise<number> {
  const { count } = await supabaseSistema().from("cola_emails").select("id", { count: "exact", head: true }).is("enviado_at", null).eq("fallido", false);
  return count ?? 0;
}

/** Borra de la cola lo enviado hace más de 30 días (tiene emails de personas: no se guarda de más). */
export async function limpiarCola() {
  const hace30 = new Date(Date.now() - 30 * 864e5).toISOString();
  const { error } = await supabaseSistema().from("envios").delete().lt("created_at", hace30);
  if (error) console.error("[cola] limpiar", error.message);
}

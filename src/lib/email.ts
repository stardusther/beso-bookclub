import "server-only";
import { supabaseSistema } from "./supabase/server";

export type Destinataria = { email: string; nombre?: string };
export type Email = { para: Destinataria; asunto: string; html: string };

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const REMITENTE = {
  email: process.env.EMAIL_REMITENTE ?? "hola@besobookclub.es",
  nombre: process.env.EMAIL_REMITENTE_NOMBRE ?? "BESO bookclub",
};

/**
 * Envía un email. En producción usa Brevo (BREVO_API_KEY); en local, sin clave,
 * lo deja en Mailpit (http://127.0.0.1:54324) para poder verlo.
 * Nunca lanza: un email que falla no debe romper una inscripción.
 */
export async function enviarEmail({ para, asunto, html }: Email): Promise<boolean> {
  try {
    const key = process.env.BREVO_API_KEY;
    const res = key
      ? await fetch("https://api.brevo.com/v3/smtp/email", {
          method: "POST",
          headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify({
            sender: { email: REMITENTE.email, name: REMITENTE.nombre },
            to: [{ email: para.email, name: para.nombre }],
            subject: asunto,
            htmlContent: html,
          }),
        })
      : await fetch(`${process.env.MAILPIT_URL ?? "http://127.0.0.1:54324"}/api/v1/send`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            From: { Email: REMITENTE.email, Name: REMITENTE.nombre },
            To: [{ Email: para.email, Name: para.nombre ?? "" }],
            Subject: asunto,
            HTML: html,
          }),
        });
    if (!res.ok) {
      console.error("[email] fallo", res.status, await res.text());
      return false;
    }
    await contarEnviados(1);
    return true;
  } catch (e) {
    console.error("[email] error", e);
    return false;
  }
}

/** Envía muchos, de pocos en pocos, y devuelve cuántos salieron. */
export async function enviarVarios(emails: Email[]): Promise<number> {
  let ok = 0;
  for (let i = 0; i < emails.length; i += 5) {
    const r = await Promise.all(emails.slice(i, i + 5).map(enviarEmail));
    ok += r.filter(Boolean).length;
  }
  return ok;
}

/** Suma emails al contador de hoy (para no pasar del límite diario de Brevo, ver lib/cola.ts). */
async function contarEnviados(n: number) {
  const { error } = await supabaseSistema().rpc("sumar_emails", { p_n: n });
  if (error) console.error("[email] no se pudo contar", error.message);
}

export const url = (ruta: string) => `${SITE}${ruta}`;

import type { EstadoEnvio as Estado } from "@/lib/cola";
import { LIMITE_DIARIO, reparto } from "@/lib/cupo";

/** Cómo va un envío grande ya hecho (agenda, aviso de la revista). */
export function EstadoEnvio({ e }: { e: Estado }) {
  return (
    <>
      {e.pendientes > 0
        ? <>Han salido {e.enviados} de {e.total}. Faltan {e.pendientes}: salen en los próximos días a las 10:00, por el límite de emails al día.</>
        : <>Ha llegado a {e.enviados} {e.enviados === 1 ? "persona" : "personas"}.</>}
      {e.fallidos > 0 && <> {e.fallidos} no se {e.fallidos === 1 ? "pudo" : "pudieron"} enviar (email mal escrito o rechazado).</>}
    </>
  );
}

/** Aviso antes de enviar: si no cabe todo hoy, cuánto sale hoy y cuánto después. */
export function AvisoReparto({ total, enviadosHoy }: { total: number; enviadosHoy: number }) {
  const r = reparto(total, enviadosHoy);
  if (r.resto === 0) return null;
  return (
    <p className="aviso-reparto">
      Hoy caben {r.hoy} de {total} emails (Brevo deja unos {LIMITE_DIARIO} al día y una parte se guarda para las confirmaciones).
      Los otros {r.resto} salen {r.diasMas === 1 ? "mañana" : `en los próximos ${r.diasMas} días`} a las 10:00, así que a algunas personas les puede llegar más tarde.
    </p>
  );
}

/** Texto para la confirmación del botón «Enviar». */
export function preguntaEnvio(que: string, total: number, enviadosHoy: number, extra = "") {
  const r = reparto(total, enviadosHoy);
  const cuando = r.resto === 0 ? "" : ` Hoy salen ${r.hoy} y los otros ${r.resto}, ${r.diasMas === 1 ? "mañana" : "en los próximos días"} a las 10:00.`;
  return `¿Enviar ${que} a ${total} miembros?${cuando}${extra}`;
}

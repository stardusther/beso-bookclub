import type { EstadoEnvio as Estado } from "@/lib/cola";
import { reparto } from "@/lib/cupo";

/** «mañana» o «en los próximos 3 días». */
const cuando = (dias: number) => (dias === 1 ? "mañana" : `en los próximos ${dias} días`);

/** Cómo va un envío grande ya hecho (agenda, aviso de la revista). */
export function EstadoEnvio({ e }: { e: Estado }) {
  return (
    <>
      {e.pendientes > 0
        ? <>Han salido {e.enviados} de {e.total}. El resto sale a las 10:00 de los próximos días.</>
        : <>Ha llegado a {e.enviados} {e.enviados === 1 ? "persona" : "personas"}.</>}
      {e.fallidos > 0 && <> {e.fallidos} no {e.fallidos === 1 ? "ha llegado" : "han llegado"} (email mal escrito).</>}
    </>
  );
}

/** Aviso antes de enviar: si no cabe todo hoy, cuánto sale hoy y cuánto después. */
export function AvisoReparto({ total, enviadosHoy }: { total: number; enviadosHoy: number }) {
  const r = reparto(total, enviadosHoy);
  if (r.resto === 0) return null;
  return (
    <p className="aviso-reparto">
      Hoy solo pueden salir {r.hoy} emails. Los otros {r.resto} salen {cuando(r.diasMas)} a las 10:00, así que a algunas personas les llegará más tarde.
    </p>
  );
}

/** Texto para la confirmación del botón «Enviar». */
export function preguntaEnvio(que: string, total: number, enviadosHoy: number, extra = "") {
  const r = reparto(total, enviadosHoy);
  const partes = r.resto === 0 ? "" : ` Hoy salen ${r.hoy} y el resto, ${cuando(r.diasMas)}.`;
  return `¿Enviar ${que} a ${total} miembros?${partes}${extra}`;
}

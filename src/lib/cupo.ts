/**
 * Cuántos emails de la cola pueden salir hoy sin pasar del límite diario de Brevo.
 * Se deja siempre un hueco (`RESERVA`) para los emails de una sola persona que llegan
 * a lo largo del día: confirmaciones al apuntarse, lista de espera, recordatorios…
 */
export const LIMITE_DIARIO = Number(process.env.EMAILS_AL_DIA ?? 300);
export const RESERVA = 40;

export function cuantosCabenHoy(enviadosHoy: number, limite = LIMITE_DIARIO, reserva = RESERVA): number {
  return Math.max(0, limite - reserva - enviadosHoy);
}

/** Cómo se reparte un envío de `total` emails: cuántos salen hoy y en cuántos días más acaba. */
export function reparto(total: number, enviadosHoy: number, limite = LIMITE_DIARIO, reserva = RESERVA) {
  const hoy = Math.min(total, cuantosCabenHoy(enviadosHoy, limite, reserva));
  const porDia = Math.max(1, limite - reserva);
  return { hoy, resto: total - hoy, diasMas: Math.ceil((total - hoy) / porDia) };
}

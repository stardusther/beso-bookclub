/** Todo se muestra en hora de Granada, venga de donde venga quien visita. */
export const ZONA = "Europe/Madrid";

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-ES", { timeZone: ZONA, ...o });

export const diaNum = (d: Date | string) => fmt({ day: "numeric" }).format(new Date(d));
export const mesCorto = (d: Date | string) => fmt({ month: "short" }).format(new Date(d)).replace(".", "");
export const diaSemana = (d: Date | string) => {
  const s = fmt({ weekday: "long" }).format(new Date(d));
  return s[0].toUpperCase() + s.slice(1);
};
export const hora = (d: Date | string) => fmt({ hour: "2-digit", minute: "2-digit" }).format(new Date(d));
export const fechaCorta = (d: Date | string) => {
  const s = fmt({ weekday: "short", day: "numeric", month: "short" }).format(new Date(d)).replace(/\./g, "");
  return s[0].toUpperCase() + s.slice(1);
};
export const fechaLarga = (d: Date | string) => fmt({ weekday: "long", day: "numeric", month: "long" }).format(new Date(d));
export const mesAnio = (d: Date | string) => {
  const s = fmt({ month: "long", year: "numeric" }).format(new Date(d));
  return s[0].toUpperCase() + s.slice(1);
};

export function rangoHoras(inicio: string, fin: string | null) {
  return fin ? `${hora(inicio)} – ${hora(fin)}` : hora(inicio);
}

/** Primer día del mes actual en Granada, como 'YYYY-MM-01'. */
export function mesActual(ahora = new Date()): string {
  const parts = fmt({ year: "numeric", month: "2-digit" }).formatToParts(ahora);
  const g = (t: string) => parts.find((p) => p.type === t)!.value;
  return `${g("year")}-${g("month")}-01`;
}

/** Convierte 'YYYY-MM-DD' + 'HH:MM' (hora de Granada) a ISO UTC. */
export function isoDesdeLocal(fecha: string, horaLocal: string): string {
  const [y, mo, d] = fecha.split("-").map(Number);
  const [h, mi] = horaLocal.split(":").map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  // diferencia entre la hora de Granada y UTC en ese instante
  const parts = fmt({ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date(guess));
  const g = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  const comoLocal = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"));
  return new Date(guess - (comoLocal - guess)).toISOString();
}

/** ISO UTC → { fecha: 'YYYY-MM-DD', hora: 'HH:MM' } en hora de Granada (para formularios). */
export function localDesdeIso(iso: string) {
  const parts = fmt({ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date(iso));
  const g = (t: string) => parts.find((p) => p.type === t)!.value;
  return { fecha: `${g("year")}-${g("month")}-${g("day")}`, hora: `${g("hour")}:${g("minute")}` };
}

/** ISO de hace n días (para filtros del panel). */
export const haceDias = (n: number) => new Date(Date.now() - n * 864e5).toISOString();

/** Fecha de relleno para las actividades con «fecha por concretar»: las ordena al final. */
export const FECHA_POR_CONCRETAR = "2099-12-31T11:00:00.000Z";

/** «Sábado 12 de diciembre · 18:00 – 20:00», o «Fecha por concretar». */
export function cuando(a: { inicio: string; fin: string | null; fecha_por_concretar?: boolean }, corta = false) {
  if (a.fecha_por_concretar) return "Fecha por concretar";
  return `${corta ? fechaCorta(a.inicio) : fechaLarga(a.inicio)} · ${rangoHoras(a.inicio, a.fin)}`;
}

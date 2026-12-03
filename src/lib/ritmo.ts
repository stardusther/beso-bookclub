export type Tramo = { domingo: string; desde: number; hasta: number; estado: "hecho" | "ahora" | "futuro" };

/** Domingos de un mes ('YYYY-MM-01') como 'YYYY-MM-DD'. */
export function domingosDelMes(mes: string): string[] {
  const [y, m] = mes.split("-").map(Number);
  const out: string[] = [];
  const d = new Date(Date.UTC(y, m - 1, 1));
  while (d.getUTCMonth() === m - 1) {
    if (d.getUTCDay() === 0) out.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

/**
 * Reparte las páginas del libro en un tramo por domingo (los domingos se comenta).
 * `hoy` es 'YYYY-MM-DD' en hora de Granada: el tramo «ahora» es el del próximo domingo.
 */
export function ritmoDeLectura(mes: string, paginas: number, hoy: string): Tramo[] {
  const doms = domingosDelMes(mes);
  if (doms.length === 0 || paginas < 1) return [];
  const n = doms.length;
  const base = Math.floor(paginas / n);
  const resto = paginas % n;
  let desde = 1;
  let ahoraAsignado = false;
  return doms.map((domingo, i) => {
    const tam = base + (i < resto ? 1 : 0);
    const hasta = desde + tam - 1;
    let estado: Tramo["estado"] = "futuro";
    if (domingo < hoy) estado = "hecho";
    else if (!ahoraAsignado) { estado = "ahora"; ahoraAsignado = true; }
    const t = { domingo, desde, hasta, estado };
    desde = hasta + 1;
    return t;
  });
}

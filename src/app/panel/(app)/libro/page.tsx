import Link from "next/link";
import { organizadora } from "@/lib/panel";
import { fechaCorta, mesActual, mesAnio } from "@/lib/fechas";
import type { Libro } from "@/lib/tipos";
import { LibroForm } from "./LibroForm";

/** Meses que se pueden elegir: desde hace 2 meses hasta dentro de 6. */
function mesesElegibles() {
  const [y, m] = mesActual().split("-").map(Number);
  return Array.from({ length: 9 }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 + i - 2, 1));
    return d.toISOString().slice(0, 7);
  });
}

export default async function LibroPagina({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const { sb } = await organizadora();
  const mesSel = (await searchParams).mes ?? mesActual().slice(0, 7);
  const [{ data: libro }, { data: acts }, { data: todos }] = await Promise.all([
    sb.from("libros").select("*").eq("mes", `${mesSel}-01`).maybeSingle<Libro>(),
    sb.from("actividades").select("id, titulo, inicio, fecha_por_concretar").gte("inicio", `${mesSel}-01`).order("inicio").limit(30),
    sb.from("libros").select("mes, titulo").order("mes", { ascending: false }).limit(24),
  ]);
  const conLibro = new Set((todos ?? []).map((l) => l.mes.slice(0, 7)));

  return (
    <>
      <div className="titulo"><h2 className="groovy">Libro del mes</h2></div>
      <div className="filtro-barra" role="group" aria-label="Elegir mes">
        {mesesElegibles().map((m) => (
          <Link key={m} href={`/panel/libro?mes=${m}`} className={`btn sm ${m === mesSel ? "" : "ghost"}`} aria-current={m === mesSel ? "page" : undefined}>
            {mesAnio(`${m}-15T12:00:00Z`)}{conLibro.has(m) ? " ✓" : ""}
          </Link>
        ))}
      </div>
      <LibroForm
        key={mesSel}
        mes={mesSel}
        libro={libro}
        actividades={(acts ?? []).map((a) => ({ id: a.id, texto: `${(a.fecha_por_concretar ? "Por concretar" : fechaCorta(a.inicio))} · ${a.titulo}` }))}
      />
      <p className="muted" style={{ fontSize: 13.5, marginTop: 18 }}>
        El libro sale en la web durante su mes. Al pasar al mes siguiente, se mueve solo a «Ya hemos leído».
      </p>
    </>
  );
}

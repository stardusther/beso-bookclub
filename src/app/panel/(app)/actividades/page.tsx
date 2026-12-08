import Link from "next/link";
import { organizadora } from "@/lib/panel";
import { fechaCorta, hora } from "@/lib/fechas";
import type { Actividad } from "@/lib/tipos";

type Fila = Actividad & { ocupadas: number; en_espera: number };

export default async function Actividades({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const { sb } = await organizadora();
  const pasadas = (await searchParams).ver === "pasadas";
  const ahora = new Date().toISOString();
  const q = sb.from("actividades").select("*, inscripciones(estado)");
  const { data } = await (pasadas ? q.lt("inicio", ahora).order("inicio", { ascending: false }).limit(50) : q.gte("inicio", ahora).order("inicio"));
  const filas: Fila[] = (data ?? []).map(({ inscripciones, ...a }) => ({
    ...(a as Actividad),
    precio: Number(a.precio),
    ocupadas: (inscripciones as { estado: string }[]).filter((i) => i.estado === "confirmada").length,
    en_espera: (inscripciones as { estado: string }[]).filter((i) => i.estado === "espera").length,
  }));

  return (
    <>
      <div className="titulo"><h2 className="groovy">Actividades</h2><Link className="btn" href="/panel/actividades/nueva">+ Nueva actividad</Link></div>
      <div className="filtro-barra">
        <Link className={`btn sm ${pasadas ? "ghost" : ""}`} href="/panel/actividades">Próximas</Link>
        <Link className={`btn sm ${pasadas ? "" : "ghost"}`} href="/panel/actividades?ver=pasadas">Pasadas</Link>
      </div>
      <div className="card" style={{ padding: "8px 12px" }}>
        {filas.length === 0 ? (
          <p className="vacio-estado">{pasadas ? "Aún no hay actividades pasadas." : <>No hay actividades próximas. <Link href="/panel/actividades/nueva">Crea la primera</Link>.</>}</p>
        ) : (
          <table className="tabla-fichas">
            <thead><tr><th>Fecha</th><th>Actividad</th><th className="ocultar-movil">Plazas</th><th><span className="sr-only">Acciones</span></th></tr></thead>
            <tbody>
              {filas.map((e) => {
                const libres = e.aforo - e.ocupadas;
                return (
                  <tr key={e.id} className={pasadas ? "pasada" : ""}>
                    <td style={{ whiteSpace: "nowrap" }}>{e.fecha_por_concretar ? <b>Por concretar</b> : <><b>{fechaCorta(e.inicio)}</b><br /><span className="muted">{hora(e.inicio)}</span></>}</td>
                    <td>{e.titulo}
                      <div style={{ marginTop: 4, display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {!e.publicada && <span className="pill espera">Oculta</span>}
                        {libres <= 0 ? <span className="pill lleno">Completo{e.en_espera ? ` · ${e.en_espera} en espera` : ""}</span>
                          : <span className={`pill ${libres <= 3 ? "pocas" : "ok"}`}>Quedan {libres}</span>}
                        {e.precio_voluntad ? <span className="pill pocas">La voluntad</span> : e.precio > 0 ? <span className="pill pocas">{e.precio} €</span> : <span className="pill ok">Gratis</span>}
                      </div>
                    </td>
                    <td className="ocultar-movil">{e.ocupadas}/{e.aforo}<div className="mini-barra"><i style={{ width: `${Math.min(100, (e.ocupadas / e.aforo) * 100)}%` }} /></div></td>
                    <td className="celda-acciones"><div className="acciones-fila">
                      <Link className="btn ghost sm" href={`/panel/inscritas?actividad=${e.id}`}>Inscritas</Link>
                      <Link className="btn ghost sm" href={`/panel/actividades/${e.id}`}>Editar</Link>
                    </div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

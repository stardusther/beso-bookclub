import Link from "next/link";
import { organizadora } from "@/lib/panel";
import { BotonConfirmar } from "@/components/panel/Confirmar";
import type { Miembro } from "@/lib/tipos";
import { borrarMiembro, marcarAnadida } from "../acciones";

export default async function Miembros({ searchParams }: { searchParams: Promise<{ q?: string; filtro?: string }> }) {
  const { sb } = await organizadora();
  const { q = "", filtro } = await searchParams;
  let consulta = sb.from("miembros").select("*").order("created_at", { ascending: false }).limit(500);
  const limpio = q.trim().replace(/[%,()]/g, "");
  if (limpio) consulta = consulta.or(`nombre.ilike.%${limpio}%,email.ilike.%${limpio}%,instagram.ilike.%${limpio}%`);
  if (filtro === "pendientes") consulta = consulta.eq("anadida_grupo", false);
  const { data } = await consulta.returns<Miembro[]>();
  const { count: total } = await sb.from("miembros").select("*", { count: "exact", head: true });

  return (
    <>
      <div className="titulo"><h2 className="groovy">Miembros del club</h2>
        <a className="btn ghost" href="/panel/descargar">⬇ Descargar lista</a></div>
      <form className="filtro-barra" role="search">
        <div className="f" style={{ flex: "1 1 260px", maxWidth: 420 }}>
          <label htmlFor="q" className="sr-only">Buscar</label>
          <input id="q" name="q" type="search" defaultValue={q} placeholder="Buscar por nombre, email o @instagram" />
        </div>
        <button className="btn ghost sm">Buscar</button>
        <Link className={`btn sm ${filtro === "pendientes" ? "" : "ghost"}`} href={filtro === "pendientes" ? "/panel/miembros" : "/panel/miembros?filtro=pendientes"}>
          Solo pendientes de añadir
        </Link>
      </form>
      <p className="muted">{total ?? 0} miembros en total</p>
      <div className="card" style={{ padding: "8px 12px" }}>
        {data?.length ? (
          <table>
            <thead><tr><th>Nombre</th><th>Instagram</th><th className="ocultar-movil">Email</th><th className="ocultar-movil">Agenda</th><th className="ocultar-movil">Desde</th><th><span className="sr-only">Acciones</span></th></tr></thead>
            <tbody>
              {data.map((m) => (
                <tr key={m.id}>
                  <td>{m.nombre}</td>
                  <td><a href={`https://www.instagram.com/${m.instagram.replace(/^@/, "")}/`} target="_blank" rel="noopener noreferrer" style={{ color: "var(--rojo)" }}>{m.instagram}</a></td>
                  <td className="ocultar-movil muted">{m.email}</td>
                  <td className="ocultar-movil">{m.quiere_agenda ? <span className="pill ok">Sí</span> : <span className="muted">No</span>}</td>
                  <td className="ocultar-movil muted">{new Date(m.created_at).toLocaleDateString("es-ES", { month: "short", year: "numeric" })}</td>
                  <td><div className="acciones-fila">
                    <form action={marcarAnadida}>
                      <input type="hidden" name="id" value={m.id} />
                      <input type="hidden" name="valor" value={m.anadida_grupo ? "0" : "1"} />
                      {m.anadida_grupo
                        ? <button className="pill ok" style={{ border: 0, cursor: "pointer" }} title="Desmarcar">Añadida ✓</button>
                        : <button className="btn ghost sm">Marcar añadida</button>}
                    </form>
                    <form action={borrarMiembro}>
                      <input type="hidden" name="id" value={m.id} />
                      <BotonConfirmar pregunta={`¿Borrar a ${m.nombre} del club? Se borran sus datos.`}>Borrar</BotonConfirmar>
                    </form>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="vacio-estado">{q || filtro ? "No hay nadie con ese filtro." : "Aún no se ha unido nadie desde la web."}</p>}
      </div>
      <p className="muted" style={{ fontSize: 13.5 }}>«Marcar añadida» os sirve para apuntar a quién ya habéis metido en el grupo de WhatsApp o en el canal.</p>
    </>
  );
}

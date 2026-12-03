import Link from "next/link";
import { organizadora } from "@/lib/panel";
import { fechaCorta, haceDias } from "@/lib/fechas";
import { BotonConfirmar } from "@/components/panel/Confirmar";
import type { Inscripcion } from "@/lib/tipos";
import { darPlaza, quitarInscripcion } from "../acciones";
import { Escribir } from "./Escribir";
import { SelectorActividad } from "./SelectorActividad";

export default async function Inscritas({ searchParams }: { searchParams: Promise<{ actividad?: string }> }) {
  const { sb } = await organizadora();
  const { data: acts } = await sb.from("actividades").select("id, titulo, inicio, aforo, fecha_por_concretar")
    .gte("inicio", haceDias(30)).order("inicio");
  const sel = (await searchParams).actividad || acts?.find((a) => new Date(a.inicio) > new Date())?.id || acts?.[0]?.id;
  const act = acts?.find((a) => a.id === sel);
  const { data } = sel
    ? await sb.from("inscripciones").select("*").eq("actividad_id", sel).neq("estado", "cancelada").order("created_at").returns<Inscripcion[]>()
    : { data: [] as Inscripcion[] };
  const confirmadas = (data ?? []).filter((i) => i.estado === "confirmada");
  const espera = (data ?? []).filter((i) => i.estado === "espera");

  return (
    <>
      <div className="titulo"><h2 className="groovy">Inscritas</h2>
        {act && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <a className="btn ghost" href={`/panel/descargar?actividad=${act.id}`}>⬇ Descargar lista</a>
            <Escribir actividad={act.id} confirmadas={confirmadas.length} espera={espera.length} />
          </div>
        )}
      </div>
      {!acts?.length ? (
        <div className="card vacio-estado">Aún no hay actividades. <Link href="/panel/actividades/nueva">Crea una</Link>.</div>
      ) : (
        <>
          <SelectorActividad actual={sel!} opciones={acts.map((a) => ({ id: a.id, texto: `${(a.fecha_por_concretar ? "Por concretar" : fechaCorta(a.inicio))} · ${a.titulo}` }))} />
          <p className="muted"><b style={{ color: "var(--tinta)" }}>{confirmadas.length}/{act?.aforo}</b> plazas ocupadas{espera.length ? ` · ${espera.length} en lista de espera` : ""}</p>
          <div className="card" style={{ padding: "8px 12px" }}>
            {data?.length ? (
              <table>
                <thead><tr><th>Nombre</th><th className="ocultar-movil">Email</th><th>Estado</th><th><span className="sr-only">Acciones</span></th></tr></thead>
                <tbody>
                  {[...confirmadas, ...espera].map((i) => (
                    <tr key={i.id}>
                      <td>{i.nombre}</td>
                      <td className="ocultar-movil muted"><a href={`mailto:${i.email}`} style={{ color: "inherit" }}>{i.email}</a></td>
                      <td>{i.estado === "confirmada" ? <span className="pill ok">Confirmada</span> : <span className="pill espera">Espera #{espera.indexOf(i) + 1}</span>}</td>
                      <td><div className="acciones-fila">
                        {i.estado === "espera" && (
                          <form action={darPlaza}><input type="hidden" name="id" value={i.id} />
                            <BotonConfirmar pregunta={`¿Dar plaza a ${i.nombre} aunque supere el aforo? Le llegará un email.`}>Dar plaza</BotonConfirmar></form>
                        )}
                        <form action={quitarInscripcion}><input type="hidden" name="id" value={i.id} />
                          <BotonConfirmar pregunta={`¿Quitar a ${i.nombre}?${i.estado === "confirmada" ? " Su plaza pasa a la siguiente de la lista de espera." : ""}`}>Quitar</BotonConfirmar></form>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <p className="vacio-estado">Todavía no se ha apuntado nadie.</p>}
          </div>
          <p className="muted" style={{ fontSize: 13.5 }}>Si alguien cancela (desde su email o aquí), la primera de la lista de espera pasa a confirmada y le llega un email.</p>
        </>
      )}
    </>
  );
}

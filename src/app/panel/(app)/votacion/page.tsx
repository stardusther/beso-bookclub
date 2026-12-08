import Link from "next/link";
import { after } from "next/server";
import { organizadora } from "@/lib/panel";
import { fechaCorta, fechaLarga, hora, isoDesdeLocal, localDesdeIso, mesActual, mesAnio } from "@/lib/fechas";
import type { Votacion } from "@/lib/tipos";
import { avisarOrganizadoras, cerrarVotacionesVencidas } from "@/lib/votaciones";
import { BotonConfirmar } from "@/components/panel/Confirmar";
import { anunciarGanadora, borrarVotacion, borrarVoto, quitarGanadora } from "../acciones";
import { VotacionForm } from "./VotacionForm";

/** Los 6 meses siguientes al actual. */
function mesesSiguientes() {
  const [y, m] = mesActual().split("-").map(Number);
  return Array.from({ length: 6 }, (_, i) => new Date(Date.UTC(y, m + i, 1)).toISOString().slice(0, 7));
}

/** Por defecto se vota hasta el día 25 del mes actual a las 23:59. */
function cierrePorDefecto() {
  const [y, m] = mesActual().split("-");
  return localDesdeIso(isoDesdeLocal(`${y}-${m}-25`, "23:59"));
}

type Voto = { id: string; candidata_id: string; email: string; created_at: string };

export default async function VotacionPagina({ searchParams }: { searchParams: Promise<{ id?: string; nueva?: string }> }) {
  const { sb } = await organizadora();
  const { id, nueva } = await searchParams;
  // Si alguna ha vencido y nadie ha entrado en la web desde entonces, se cierra ahora (igual que en la portada).
  const cierres = await cerrarVotacionesVencidas();
  if (cierres.length) after(() => avisarOrganizadoras(cierres));
  const { data: todas } = await sb.from("votaciones").select("*, candidatas!candidatas_votacion_id_fkey(*)")
    .order("mes", { ascending: false }).limit(12).returns<Votacion[]>();
  const lista = todas ?? [];
  const v = nueva ? undefined : lista.find((x) => x.id === id) ?? lista[0];
  v?.candidatas.sort((a, b) => a.orden - b.orden);
  const { data: votos } = v
    ? await sb.from("votos").select("id, candidata_id, email, created_at").eq("votacion_id", v.id).order("created_at", { ascending: false }).returns<Voto[]>()
    : { data: [] as Voto[] };
  const recuento = new Map<string, number>();
  for (const x of votos ?? []) recuento.set(x.candidata_id, (recuento.get(x.candidata_id) ?? 0) + 1);
  const total = votos?.length ?? 0;
  const orden = [...(v?.candidatas ?? [])].sort((a, b) => (recuento.get(b.id) ?? 0) - (recuento.get(a.id) ?? 0));
  // La que va primera solo se destaca si va por delante de verdad (con votos y sin empate).
  const votosDe = (cid?: string) => (cid ? recuento.get(cid) ?? 0 : 0);
  const lider = votosDe(orden[0]?.id) > votosDe(orden[1]?.id) ? orden[0]?.id : undefined;
  const ocupados = new Set(lista.map((x) => x.mes.slice(0, 7)));
  const meses = mesesSiguientes().filter((m) => !ocupados.has(m) || m === v?.mes.slice(0, 7));
  const titulo = (cid: string) => v?.candidatas.find((c) => c.id === cid)?.titulo ?? "—";

  return (
    <>
      <div className="titulo">
        <h2 className="groovy">Votación del libro</h2>
        {!nueva && <Link className="btn" href="/panel/votacion?nueva=1">+ Nueva votación</Link>}
      </div>

      {lista.length > 1 && !nueva && (
        <div className="filtro-barra" role="group" aria-label="Elegir votación">
          {lista.map((x) => (
            <Link key={x.id} href={`/panel/votacion?id=${x.id}`} className={`btn sm ${x.id === v?.id ? "" : "ghost"}`}>
              {mesAnio(x.mes + "T12:00:00Z")}{x.ganadora_id ? " ✓" : ""}
            </Link>
          ))}
        </div>
      )}

      {!v && !nueva && (
        <div className="card vacio-estado">
          <p>Aún no hay ninguna votación. Elegid 2 a 5 libros y que el club decida cuál se lee el mes que viene.</p>
          <Link className="btn" href="/panel/votacion?nueva=1">Crear la primera votación</Link>
        </div>
      )}

      {nueva && (
        <VotacionForm meses={meses} mesPorDefecto={meses[0]} cierrePorDefecto={cierrePorDefecto()} />
      )}

      {v && (
        <>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>
              {mesAnio(v.mes + "T12:00:00Z")} · {total} {total === 1 ? "voto" : "votos"}
            </h3>
            <p className="muted" style={{ marginTop: -6 }}>
              <EstadoVotacion v={v} ganadora={v.ganadora_id ? titulo(v.ganadora_id) : null} />
            </p>
            <table>
              <thead><tr><th>Libro</th><th>Votos</th><th><span className="sr-only">Acciones</span></th></tr></thead>
              <tbody>
                {orden.map((c) => {
                  const n = recuento.get(c.id) ?? 0;
                  return (
                    <tr key={c.id}>
                      <td><b>{c.titulo}</b><br /><span className="muted">{c.autora}</span></td>
                      <td>{n} {total > 0 && <span className="muted">({Math.round((n / total) * 100)}%)</span>}
                        {c.id === lider && !v.ganadora_id && <> <span className="pill ok">Va ganando</span></>}
                        {c.id === v.ganadora_id && <> <span className="pill ok">Ganadora</span></>}</td>
                      <td style={{ textAlign: "right" }}>
                        {!v.ganadora_id && (
                          <form action={anunciarGanadora}>
                            <input type="hidden" name="candidata" value={c.id} />
                            <BotonConfirmar className={`btn sm ${c.id === lider ? "" : "ghost"}`}
                              pregunta={`¿Anunciar «${c.titulo}» como ganadora? Pasará a ser el libro de ${mesAnio(v.mes + "T12:00:00Z")} en la web.`}>
                              Anunciar ganadora
                            </BotonConfirmar>
                          </form>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {v.ganadora_id && (
              <form action={quitarGanadora} style={{ marginTop: 14 }}>
                <input type="hidden" name="id" value={v.id} />
                <BotonConfirmar pregunta="¿Quitar la ganadora? La votación vuelve a mostrarse como antes. El libro del mes no se borra: cámbialo en «Libro del mes» si hace falta.">
                  Me he equivocado: quitar ganadora
                </BotonConfirmar>
              </form>
            )}
          </div>

          {!v.ganadora_id && (
            <>
              <h3 style={{ margin: "24px 0 10px" }}>Editar candidatas y fecha de cierre</h3>
              <VotacionForm key={v.id} v={v} meses={meses} mesPorDefecto={v.mes.slice(0, 7)} cierrePorDefecto={localDesdeIso(v.cierra_at)} />
            </>
          )}

          {total > 0 && (
            <details className="card" style={{ marginTop: 18 }}>
              <summary style={{ cursor: "pointer", fontWeight: 600 }}>Ver quién ha votado ({total})</summary>
              <p className="muted">Si ves votos raros (emails inventados, muchos seguidos), puedes borrarlos.</p>
              <table>
                <tbody>
                  {(votos ?? []).map((x) => (
                    <tr key={x.id}>
                      <td>{x.email}</td><td>{titulo(x.candidata_id)}</td><td className="muted ocultar-movil">{fechaCorta(x.created_at)}, {hora(x.created_at)}</td>
                      <td style={{ textAlign: "right" }}>
                        <form action={borrarVoto}>
                          <input type="hidden" name="voto" value={x.id} /><input type="hidden" name="votacion" value={v.id} />
                          <BotonConfirmar pregunta={`¿Borrar el voto de ${x.email}?`}>Borrar</BotonConfirmar>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          )}

          <form action={borrarVotacion} style={{ marginTop: 18 }}>
            <input type="hidden" name="id" value={v.id} />
            <BotonConfirmar pregunta="¿Borrar esta votación con todos sus votos? No se puede deshacer.">Borrar esta votación</BotonConfirmar>
          </form>
        </>
      )}
    </>
  );
}

/** Una frase con cómo está la votación: con ganadora, vencida sin ganadora o abierta. */
function EstadoVotacion({ v, ganadora }: { v: Votacion; ganadora: string | null }) {
  const plazo = `${fechaLarga(v.cierra_at)} a las ${hora(v.cierra_at)}`;
  if (ganadora) return <>Ganadora anunciada: <b>{ganadora}</b>. Ya es el libro de {mesAnio(v.mes + "T12:00:00Z")}.</>;
  if (new Date(v.cierra_at) <= new Date()) {
    return <>El plazo acabó el {plazo} y no hay ganadora anunciada (hubo empate, nadie votó o la quitasteis). Anunciadla vosotras o alargad el plazo: al llegar la nueva fecha se vuelve a cerrar sola.</>;
  }
  return <>Se puede votar hasta el {plazo}. Al acabar el plazo, la más votada gana sola y pasa a ser el libro del mes.</>;
}

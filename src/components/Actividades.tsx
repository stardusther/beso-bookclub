"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { inscribirse, type ResultadoInscripcion } from "@/app/acciones";
import { cuando, diaNum, diaSemana, mesCorto, rangoHoras } from "@/lib/fechas";
import { mapsUrl, type ActividadPublica, type TipoActividad } from "@/lib/tipos";

const FILTROS: { id: "todas" | TipoActividad; texto: string }[] = [
  { id: "todas", texto: "Todas" },
  { id: "lectura", texto: "Club de lectura" },
  { id: "especial", texto: "Especiales" },
  { id: "taller", texto: "Talleres" },
];

const plural = (n: number) => (n === 1 ? "plaza" : "plazas");

export function Precio({ precio, voluntad = false }: { precio: number; voluntad?: boolean }) {
  if (voluntad) return <span className="precio">La voluntad</span>;
  return precio > 0 ? <span className="precio">{precio} €</span> : <span className="precio gratis">Gratis</span>;
}

export function Actividades({ actividades }: { actividades: ActividadPublica[] }) {
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]["id"]>("todas");
  const [abierta, setAbierta] = useState<ActividadPublica | null>(null);
  const tipos = new Set(actividades.map((a) => a.tipo));
  const lista = actividades.filter((a) => filtro === "todas" || a.tipo === filtro);

  if (actividades.length === 0) {
    return <p className="muted">Pronto anunciaremos las próximas actividades. ¡Síguenos en Instagram!</p>;
  }

  return (
    <>
      {tipos.size > 1 && (
        <div className="filtros" role="group" aria-label="Filtrar actividades">
          {FILTROS.filter((f) => f.id === "todas" || tipos.has(f.id)).map((f) => (
            <button key={f.id} className={filtro === f.id ? "on" : ""} aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)}>
              {f.texto}
            </button>
          ))}
        </div>
      )}
      <div className="grid-act">
        {lista.map((a) => {
          const libres = a.aforo - a.ocupadas;
          const lleno = libres <= 0;
          const pocas = !lleno && libres <= Math.max(3, Math.ceil(a.aforo * 0.2));
          return (
            <article className="ticket" key={a.id}>
              {lleno ? <div className="sello">Completo</div> : pocas ? <div className="sello ultimas">Últimas plazas</div> : null}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {a.imagen_url && <img className="cartel" src={a.imagen_url} alt="" loading="lazy" />}
              <div className="top">
                {a.fecha_por_concretar
                  ? <div className="fecha sin"><span className="d">¿?</span><span className="m">Fecha</span></div>
                  : <div className="fecha"><span className="d">{diaNum(a.inicio)}</span><span className="m">{mesCorto(a.inicio)}</span></div>}
                <div>
                  <span className="tipo">{a.etiqueta || ""}</span> <Precio precio={a.precio} voluntad={a.precio_voluntad} />
                  <h4>{a.titulo}</h4>
                </div>
              </div>
              <ul className="meta">
                <li><Icono tipo="hora" /><span>{a.fecha_por_concretar ? "Fecha por concretar: te avisamos por email" : `${diaSemana(a.inicio)} · ${rangoHoras(a.inicio, a.fin)}`}</span></li>
                <li><Icono tipo="lugar" />{/^por (concretar|decidir)/i.test(a.lugar) && !a.lugar_url ? <span>Lugar por concretar</span> : <a href={mapsUrl(a)} target="_blank" rel="noopener noreferrer">{a.lugar}</a>}</li>
                {a.nota && <li><Icono tipo="info" /><span>{a.nota}</span></li>}
              </ul>
              {a.descripcion && (
                <details className="mas">
                  <summary>Más información</summary>
                  <div className="desc">{a.descripcion}</div>
                </details>
              )}
              {a.enlace_url && (
                <a className="btn ghost sm enlace" href={a.enlace_url} target="_blank" rel="noopener noreferrer">{a.enlace_texto || "Más información"} ↗</a>
              )}
              <div className="perfora" />
              <div className="bottom">
                <div className={`aforo ${lleno ? "lleno" : ""}`}>
                  <span>Aforo {a.aforo} personas</span>
                  <b>{lleno ? "Sin plazas" : `Quedan ${libres} ${plural(libres)}`}</b>
                </div>
                <div className="barra"><i style={{ width: `${Math.min(100, (a.ocupadas / a.aforo) * 100)}%` }} /></div>
                {lleno && !a.lista_espera ? (
                  <button className="btn" disabled>Completo</button>
                ) : (
                  <button className={`btn ${lleno ? "wait" : ""}`} onClick={() => setAbierta(a)}>
                    {lleno ? "Entrar en lista de espera" : "Apúntate"}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {abierta && <Inscripcion actividad={abierta} cerrar={() => setAbierta(null)} />}
    </>
  );
}

export function Inscripcion({ actividad: a, cerrar }: { actividad: ActividadPublica; cerrar: () => void }) {
  const [res, accion, enviando] = useActionState<ResultadoInscripcion | null, FormData>(inscribirse, null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  useEffect(() => { if (res?.ok) router.refresh(); }, [res, router]); // actualiza las plazas de detrás
  const libres = a.aforo - a.ocupadas;
  const espera = libres <= 0;

  useEffect(() => {
    // Sin cleanup que cierre: al desmontar, el <dialog> desaparece solo. Cerrarlo
    // aquí dispararía onClose en el doble montaje de desarrollo y lo cerraría.
    const d = dialogo.current!;
    if (!d.open) d.showModal();
  }, []);

  return (
    <dialog ref={dialogo} className="modal-dialogo" aria-labelledby="m-title" onClose={cerrar}
      onClick={(e) => { if (e.target === dialogo.current) cerrar(); }}>
      <div className="sheet">
        <button className="cerrar" aria-label="Cerrar" onClick={cerrar}>×</button>
        {res?.ok ? (
          <div className="ok">
            <div className="beso" aria-hidden="true">💋</div>
            <h3 className="groovy" style={{ color: "var(--rojo)", fontSize: 30 }}>
              {res.estado === "confirmada" ? "¡Plaza reservada!" : "¡Estás en la lista!"}
            </h3>
            <p>
              {res.yaEstaba
                ? `Ya estabas en la lista con ese email, ${res.nombre}. ¡Todo en orden!`
                : res.estado === "confirmada"
                  ? `Nos vemos allí, ${res.nombre}. Te hemos mandado la confirmación por email.`
                  : `Gracias, ${res.nombre}. Si alguien libera su plaza, te la damos por orden de llegada y te avisamos por email.`}
            </p>
            <div className="entrada"><b>{a.titulo}</b><br />{cuando(a, true)}<br />{a.lugar}</div>
            <div className="acciones">
              {res.estado === "confirmada" && !a.fecha_por_concretar && <a className="btn" href={`/api/calendario/${a.id}`}>📅 Añadir a mi calendario</a>}
              <CompartirBoton titulo={a.titulo} />
            </div>
          </div>
        ) : (
          <>
            <span className="tipo">{espera ? "Lista de espera" : "Inscripción"}</span>
            <h3 id="m-title">{a.titulo}</h3>
            <div className="resumen">
              {cuando(a, true)}<br />{a.lugar}<br />
              {espera ? "Está completo: te avisamos si se libera una plaza." : <>Quedan <b style={{ color: "var(--rojo)" }}>{libres} {plural(libres)}</b></>}
              <br />Precio: <b>{a.precio_voluntad ? "la voluntad · lleva algo de efectivo" : a.precio > 0 ? `${a.precio} € · se paga allí, en efectivo o Bizum` : "gratis"}</b>
            </div>
            <form action={accion}>
              <input type="hidden" name="actividad" value={a.id} />
              <input type="text" name="web" tabIndex={-1} autoComplete="off" className="sr-only" aria-hidden="true" />
              <div className="campo"><label htmlFor="n">Nombre</label><input id="n" name="nombre" required autoComplete="given-name" placeholder="Cómo te llamamos" autoFocus /></div>
              <div className="campo"><label htmlFor="em">Email</label><input id="em" name="email" type="email" required autoComplete="email" placeholder="para la confirmación y el recordatorio" /></div>
              <label className="check"><input type="checkbox" name="privacidad" required /> <span>Acepto la <a href="/privacidad" target="_blank">política de privacidad</a></span></label>
              {res && !res.ok && <p className="error" role="alert">{res.error}</p>}
              <button className="btn" style={{ width: "100%" }} disabled={enviando}>
                {enviando ? "Un momento…" : espera ? "Apuntarme a la lista de espera" : "Reservar mi plaza"}
              </button>
            </form>
          </>
        )}
      </div>
    </dialog>
  );
}

function CompartirBoton({ titulo }: { titulo: string }) {
  const [copiado, setCopiado] = useState(false);
  async function compartir() {
    const datos = { title: "BESO bookclub", text: `¿Te vienes? ${titulo}`, url: location.origin + "/#actividades" };
    if (navigator.share) { try { await navigator.share(datos); } catch { /* cancelado */ } return; }
    await navigator.clipboard.writeText(`${datos.text} ${datos.url}`);
    setCopiado(true);
  }
  return <button className="btn ghost" onClick={compartir}>{copiado ? "¡Enlace copiado!" : "Compartir"}</button>;
}

function Icono({ tipo }: { tipo: "hora" | "lugar" | "info" }) {
  const p = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, "aria-hidden": true } as const;
  if (tipo === "hora") return <svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
  if (tipo === "lugar") return <svg {...p}><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>;
  return <svg {...p}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14z" /></svg>;
}

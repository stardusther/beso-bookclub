"use client";

import { useActionState, useState, type CSSProperties } from "react";
import { votar, type ResultadoVoto } from "@/app/acciones";
import { fechaLarga, hora } from "@/lib/fechas";
import type { Candidata, Recuento, Votacion as TVotacion } from "@/lib/tipos";
import { Labios } from "@/components/Logo";

/** Colores de las portadas dibujadas cuando no hay foto (verde, rosa, mostaza, vino, azul tinta). */
const TONOS = [["#2f5d50", "#14302a"], ["#b8577a", "#5b2238"], ["#c9853f", "#6b3a14"], ["#7b2d3a", "#3a1016"], ["#3d4f6b", "#1c2638"]];

function Portada({ c, i }: { c: Candidata; i: number }) {
  if (c.portada_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="vt-cover vt-foto" src={c.portada_url} alt={`Portada de «${c.titulo}»`} />;
  }
  const [a, b] = TONOS[i % TONOS.length];
  return (
    <span className="vt-cover" style={{ background: `linear-gradient(160deg,${a},${b})` }} aria-hidden="true">
      <span className="t">{c.titulo}</span><span className="a">{c.autora}</span>
    </span>
  );
}

/** Alturas de los lomos, para que la estantería no quede de regla. */
const ALTURAS = [270, 300, 285, 260, 290];
const iniciales = (autora: string) => autora.split(/\s+/).filter(Boolean).map((p) => p[0]).join("").slice(0, 3);

const porcentaje = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);

function Barras({ candidatas, recuento, elegida }: { candidatas: Candidata[]; recuento: Recuento; elegida?: string }) {
  const total = Object.values(recuento).reduce((s, n) => s + n, 0);
  const orden = [...candidatas].sort((a, b) => (recuento[b.id] ?? 0) - (recuento[a.id] ?? 0));
  return (
    <>
      <p className="vt-sub">Así va la cosa · {total} {total === 1 ? "voto" : "votos"}</p>
      {orden.map((c) => {
        const pc = porcentaje(recuento[c.id] ?? 0, total);
        return (
          <div className={`vt-fila ${c.id === elegida ? "tuya" : ""}`} key={c.id}>
            <span className="n">{c.titulo}{c.id === elegida && <small> · tu voto</small>}</span>
            <div className="vt-barra" role="img" aria-label={`${pc} %`}><i style={{ width: `${pc}%` }} /></div>
            <span className="pc">{pc}%</span>
          </div>
        );
      })}
    </>
  );
}

export function Votacion({ votacion: v, resultados, cerrada, nombreMes }: {
  votacion: TVotacion; resultados: Recuento | null; cerrada: boolean; nombreMes: string;
}) {
  const [elegida, setElegida] = useState<string | null>(null);
  const [res, accion, enviando] = useActionState<ResultadoVoto | null, FormData>(votar, null);
  const ganadora = v.ganadora_id ? v.candidatas.find((c) => c.id === v.ganadora_id) : undefined;
  const votado = res?.ok ? res : null;
  const elegidaFinal = votado?.elegida ?? elegida;
  const abierta = !ganadora && !cerrada && !votado?.ok;
  const fichaLomo = v.candidatas.find((c) => c.id === elegidaFinal);

  if (ganadora) {
    const total = Object.values(resultados ?? {}).reduce((s, n) => s + n, 0);
    const pc = porcentaje(resultados?.[ganadora.id] ?? 0, total);
    return (
      <section id="votacion" className="vt">
        <div className="wrap">
          <div className="sec-head"><div><span className="eyebrow cond">Libro de {nombreMes}</span><h2 className="groovy">¡Ya tenemos libro!</h2></div></div>
          <div className="vt-ganadora">
            <span className="vt-sello cond">¡Ha ganado!</span>
            <Portada c={ganadora} i={v.candidatas.indexOf(ganadora)} />
            <div>
              <span className="eyebrow cond">Libro de {nombreMes}{total > 0 && ` · ${pc}% de ${total} votos`}</span>
              <h3 className="groovy">{ganadora.titulo}</h3>
              <div className="autora">{ganadora.autora}</div>
              <p>¡Gracias por votar! Lo empezamos el día 1 y lo comentamos cada domingo.</p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section id="votacion" className={`vt ${v.candidatas.length >= 4 ? "vt-muchas" : ""}`}>
      <div className="wrap">
        <div className="sec-head">
          <div><span className="eyebrow cond">Libro de {nombreMes}</span><h2 className="groovy">¡Tú eliges!</h2></div>
          <div className="vt-cuenta">
            <span className="reloj" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--rojo)" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg></span>
            {cerrada
              ? <span>La votación está cerrada. ¡Pronto anunciamos la ganadora!</span>
              : <span>Puedes votar hasta el <b>{fechaLarga(v.cierra_at)}</b> a las {hora(v.cierra_at)}</span>}
          </div>
        </div>

        {/* Libros de frente. En el móvil, con 4 o 5 candidatas, se ven como lomos (vt-muchas). */}
        <div className="vt-frente" role={abierta ? "radiogroup" : undefined} aria-label="Libros candidatos">
          {v.candidatas.map((c, i) => {
            const sel = c.id === elegidaFinal;
            return (
              <button key={c.id} type="button" className={`vt-libro ${sel ? "sel" : ""}`} disabled={!abierta}
                role={abierta ? "radio" : undefined} aria-checked={abierta ? sel : undefined}
                onClick={() => setElegida(c.id)}>
                <span className="vt-obj">
                  <span className="vt-hojas" aria-hidden="true" />
                  <Portada c={c} i={i} />
                  <span className="vt-cinta" aria-hidden="true" />
                  <span className="vt-beso" aria-hidden="true"><Labios /></span>
                </span>
                <span className="vt-ficha">
                  <span className="tit">{c.titulo}</span>
                  <span className="autora">{c.autora}</span>
                  <span className="datos">{c.paginas} páginas</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="vt-lomos">
          <div className="vt-estante" role={abierta ? "radiogroup" : undefined} aria-label="Libros candidatos">
            {v.candidatas.map((c, i) => {
              const sel = c.id === elegidaFinal;
              const [a, b] = TONOS[i % TONOS.length];
              return (
                <button key={c.id} type="button" className={`vt-lomo ${sel ? "sel" : ""}`} disabled={!abierta}
                  role={abierta ? "radio" : undefined} aria-checked={abierta ? sel : undefined}
                  aria-label={`${c.titulo}, de ${c.autora}`} onClick={() => setElegida(c.id)}
                  style={{ "--h": `${ALTURAS[i % ALTURAS.length]}px`, background: `linear-gradient(90deg,${a},${b})` } as CSSProperties}>
                  <span className="t" aria-hidden="true">{c.titulo}</span>
                  <span className="a" aria-hidden="true">{iniciales(c.autora)}</span>
                  <span className="vt-beso" aria-hidden="true"><Labios /></span>
                </button>
              );
            })}
            <span className="vt-sujeta" aria-hidden="true"><Labios /></span>
          </div>
          <div className="vt-fichalomo" aria-live="polite">
            {fichaLomo ? (
              <>
                <Portada c={fichaLomo} i={v.candidatas.indexOf(fichaLomo)} />
                <div>
                  <span className="eyebrow cond">Has elegido</span>
                  <h4>{fichaLomo.titulo}</h4>
                  <div className="autora">{fichaLomo.autora}</div>
                  <div className="datos">{fichaLomo.paginas} páginas</div>
                </div>
              </>
            ) : <p className="pista">Toca un libro de la estantería para verlo</p>}
          </div>
        </div>

        {votado ? (
          <div className="vt-resultados" role="status">
            <h3 className="groovy">¡Voto guardado!</h3>
            <Barras candidatas={v.candidatas} recuento={votado.recuento} elegida={votado.elegida} />
            <p className="vt-sub" style={{ marginTop: 18 }}>Anunciamos la ganadora al cerrar la votación, aquí y en Instagram. ¿Quieres cambiar tu voto? Recarga la página y vota otra vez con el mismo email.</p>
          </div>
        ) : abierta && (
          <div className="vt-votar">
            <div>
              <h3 className="groovy">Dale tu beso a un libro</h3>
              <p>Toca el libro que más te apetezca y deja tu email. Un voto por persona: si vuelves a votar, cambias tu voto.</p>
            </div>
            <form action={accion}>
              <input type="hidden" name="candidata" value={elegida ?? ""} />
              <input type="text" name="web" tabIndex={-1} autoComplete="off" className="sr-only" aria-hidden="true" />
              <div className="elegida" aria-live="polite">
                {elegida ? <>Tu voto: <b>{v.candidatas.find((c) => c.id === elegida)?.titulo}</b></> : "Aún no has elegido: toca un libro"}
              </div>
              <label className="sr-only" htmlFor="vt-email">Email</label>
              <input id="vt-email" name="email" type="email" required autoComplete="email" placeholder="tu@email.com" />
              <label className="check"><input type="checkbox" name="privacidad" required /> <span>Acepto la <a href="/privacidad" target="_blank">política de privacidad</a></span></label>
              {res && !res.ok && <p className="error" role="alert">{res.error}</p>}
              <button className="btn" disabled={!elegida || enviando}>{enviando ? "Un momento…" : "Votar"}</button>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}

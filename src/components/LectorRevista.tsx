"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { contarMagazine } from "@/app/acciones";

/** En pantallas anchas se ve la revista abierta (dos páginas); en el móvil, una a una. */
const ANCHO_DOBLE = 900;
/** Lo que tarda en pasar una hoja (ms) si el CSS no dice otra cosa (`--lr-giro` en globals.css). */
const GIRO = 700;

const suscribe = (consulta: string) => (cambia: () => void) => {
  const mq = matchMedia(consulta);
  mq.addEventListener("change", cambia);
  return () => mq.removeEventListener("change", cambia);
};
const consultaDoble = `(min-width: ${ANCHO_DOBLE}px)`;
const consultaQuieto = "(prefers-reduced-motion: reduce)";
const suscribeDoble = suscribe(consultaDoble);
const suscribeQuieto = suscribe(consultaQuieto);

/** Páginas que se ven a la vez: la portada sola y después pares (2-3, 4-5…), como una revista de verdad. */
function visibles(i: number, total: number, doble: boolean) {
  if (!doble || i === 0) return [i];
  const a = i % 2 ? i : i - 1;
  return [a, a + 1].filter((n) => n < total);
}

type Hueco = number | null;
/** Qué página va a cada lado del lomo. La portada va a la derecha; la última, si queda sola, a la izquierda. */
function lados(ps: number[]): [Hueco, Hueco] {
  if (ps.length === 2) return [ps[0], ps[1]];
  return ps[0] === 0 ? [null, 0] : [ps[0], null];
}

/** Una hoja que está pasando: gira sobre el lomo enseñando `frente` y, por detrás, `dorso`. */
type Giro = { dir: 1 | -1; destino: number; base: Hueco[]; frente: Hueco; dorso: Hueco };

export function LectorRevista({ numero, titulo, paginas }: { numero: number; titulo: string; paginas: string[] }) {
  const [i, setI] = useState(0);
  const [giro, setGiro] = useState<Giro | null>(null);
  const [proporcion, setProporcion] = useState(595 / 841); // A4 hasta que carga la portada
  const doble = useSyncExternalStore(suscribeDoble, () => matchMedia(consultaDoble).matches, () => false);
  const quieto = useSyncExternalStore(suscribeQuieto, () => matchMedia(consultaQuieto).matches, () => false);
  const minis = useRef<HTMLDivElement>(null);
  const lector = useRef<HTMLDivElement>(null);
  const x0 = useRef<number | null>(null);
  const total = paginas.length;
  const ps = visibles(i, total, doble);
  const clavePs = ps.join("-");

  // Una lectura por número y sesión del navegador.
  useEffect(() => {
    const clave = `beso-revista-${numero}`;
    if (sessionStorage.getItem(clave)) return;
    sessionStorage.setItem(clave, "1");
    void contarMagazine(numero, "lectura");
  }, [numero]);

  /** Va a la página `destino`, pasando la hoja con animación si toca. */
  const ir = useCallback((destino: number) => {
    destino = Math.min(total - 1, Math.max(0, destino));
    if (giro) return; // una hoja cada vez
    const desde = visibles(i, total, doble);
    const hasta = visibles(destino, total, doble);
    if (desde.join() === hasta.join()) return;
    const dir: 1 | -1 = hasta[0] > desde[0] ? 1 : -1;
    if (quieto) { setI(destino); return; }
    if (doble) {
      const [aI, aD] = lados(desde);
      const [bI, bD] = lados(hasta);
      // Adelante: la hoja de la derecha gira hacia la izquierda. Atrás: la de la izquierda, hacia la derecha.
      setGiro(dir > 0
        ? { dir, destino, base: [aI, bD], frente: aD, dorso: bI }
        : { dir, destino, base: [bI, aD], frente: aI, dorso: bD });
    } else {
      // Una página: adelante se levanta la actual y aparece la siguiente; atrás, la anterior vuelve a caer encima.
      setGiro(dir > 0
        ? { dir, destino, base: [hasta[0]], frente: desde[0], dorso: null }
        : { dir, destino, base: [desde[0]], frente: hasta[0], dorso: null });
    }
  }, [giro, i, total, doble, quieto]);

  const termina = useCallback(() => {
    if (!giro) return;
    setI(giro.destino);
    setGiro(null);
  }, [giro]);

  // Por si el navegador no avisa del final de la animación (pestaña en segundo plano…).
  useEffect(() => {
    if (!giro) return;
    const css = lector.current ? parseFloat(getComputedStyle(lector.current).getPropertyValue("--lr-giro")) * 1000 : NaN;
    const t = setTimeout(termina, (Number.isFinite(css) ? css : GIRO) + 150);
    return () => clearTimeout(t);
  }, [giro, termina]);

  const pasa = useCallback((d: 1 | -1) => {
    const v = visibles(i, total, doble);
    ir(d > 0 ? v[v.length - 1] + 1 : v[0] - 1);
  }, [i, total, doble, ir]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") pasa(1);
      if (e.key === "ArrowLeft") pasa(-1);
    };
    addEventListener("keydown", tecla);
    return () => removeEventListener("keydown", tecla);
  }, [pasa]);

  // Centra la miniatura de la página actual (sin mover la página entera).
  useEffect(() => {
    const caja = minis.current;
    const b = caja?.children[Number(clavePs.split("-")[0])] as HTMLElement | undefined;
    if (caja && b) caja.scrollTo({ left: b.offsetLeft - caja.clientWidth / 2 + b.clientWidth / 2, behavior: "smooth" });
  }, [clavePs]);

  // Deja cargadas las páginas de alrededor para que la hoja gire ya con su imagen.
  useEffect(() => {
    const [primera, ultima] = [Number(clavePs.split("-")[0]), Number(clavePs.split("-").at(-1))];
    for (const n of [ultima + 1, ultima + 2, primera - 1, primera - 2]) if (n >= 0 && n < total) new Image().src = paginas[n];
  }, [clavePs, paginas, total]);

  const pagina = (n: Hueco, extra = "") =>
    n === null ? <div className={`lr-hueco ${extra}`} /> : (
      // eslint-disable-next-line @next/next/no-img-element
      <img className={extra} src={paginas[n]} alt={`${titulo}, página ${n + 1}`} draggable={false}
        onLoad={n === 0 ? (e) => setProporcion(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight) : undefined} />
    );

  // Qué se ve debajo: las páginas fijas (si hay una hoja girando, las que quedan quietas).
  const base: Hueco[] = giro ? giro.base : doble ? lados(ps) : [ps[0]];
  // Revista cerrada (portada o contraportada sola): se centra en la mesa.
  const destinoPs = giro ? visibles(giro.destino, total, doble) : ps;
  const cerrada = doble && destinoPs.length === 1 ? (destinoPs[0] === 0 ? "cerrada-ini" : "cerrada-fin") : "";

  return (
    <div className="lector" ref={lector} style={{ "--lr-prop": proporcion } as React.CSSProperties}>
      <div className="lr-mesa"
        onTouchStart={(e) => { x0.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => {
          if (x0.current === null) return;
          const dx = e.changedTouches[0].clientX - x0.current;
          if (Math.abs(dx) > 40) pasa(dx < 0 ? 1 : -1);
          x0.current = null;
        }}>
        <button className="lr-flecha lr-ant" onClick={() => pasa(-1)} disabled={ps[0] === 0 || !!giro} aria-label="Página anterior">‹</button>
        <div className={`lr-libro ${doble ? "doble" : "sola"} ${cerrada}`}>
          {base.map((n, k) => <div key={k} className="lr-lado">{pagina(n)}</div>)}
          {giro && (
            <div className={`lr-hoja ${giro.dir > 0 ? "adelante" : "atras"}`} onAnimationEnd={(e) => { if (e.target === e.currentTarget) termina(); }} aria-hidden="true">
              <div className="lr-cara">{pagina(giro.frente)}</div>
              <div className="lr-cara lr-dorso">{pagina(giro.dorso)}</div>
            </div>
          )}
        </div>
        <button className="lr-flecha lr-sig" onClick={() => pasa(1)} disabled={ps[ps.length - 1] >= total - 1 || !!giro} aria-label="Página siguiente">›</button>
      </div>
      <p className="lr-pie" aria-live="polite">
        {ps.length > 1 ? `Páginas ${ps[0] + 1}–${ps[1] + 1}` : `Página ${ps[0] + 1}`} de {total}
      </p>
      <div className="lr-minis" ref={minis}>
        {paginas.map((src, n) => (
          <button key={n} className={ps.includes(n) ? "on" : ""} onClick={() => ir(n)} aria-label={`Ir a la página ${n + 1}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" loading="lazy" />
          </button>
        ))}
      </div>
    </div>
  );
}

/** Botón de descarga: abre el enlace del PDF y suma una descarga. */
export function DescargarRevista({ numero, enlace }: { numero: number; enlace: string }) {
  return (
    <a className="btn" href={enlace} target="_blank" rel="noopener noreferrer" onClick={() => { void contarMagazine(numero, "descarga"); }}>
      Descargar PDF
    </a>
  );
}

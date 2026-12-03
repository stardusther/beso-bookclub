"use client";
import { useRef, useState } from "react";
import { Formulario, Guardar } from "@/components/panel/Formulario";
import { ImagenInput } from "@/components/panel/ImagenInput";
import { Info } from "@/components/panel/Info";
import { localDesdeIso, mesAnio } from "@/lib/fechas";
import type { Candidata, Votacion } from "@/lib/tipos";
import { guardarVotacion } from "../acciones";

type Fila = { clave: string; c?: Candidata };

export function VotacionForm({ v, meses, mesPorDefecto, cierrePorDefecto }: {
  v?: Votacion; meses: string[]; mesPorDefecto: string; cierrePorDefecto: { fecha: string; hora: string };
}) {
  // Claves fijas (no aleatorias) para que el HTML del servidor y el del navegador coincidan.
  const contador = useRef(3);
  const nueva = (): Fila => ({ clave: `n${contador.current++}` });
  const [filas, setFilas] = useState<Fila[]>(
    v?.candidatas.length ? v.candidatas.map((c) => ({ clave: c.id, c })) : [{ clave: "n0" }, { clave: "n1" }, { clave: "n2" }],
  );
  const cierre = v ? localDesdeIso(v.cierra_at) : cierrePorDefecto;

  return (
    <Formulario accion={guardarVotacion} className="card">
      <div className="form">
        {v && <input type="hidden" name="id" value={v.id} />}
        <div className="f"><label htmlFor="mes">Libro del mes de</label>
          <select id="mes" name="mes" defaultValue={v ? v.mes.slice(0, 7) : mesPorDefecto}>
            {meses.map((m) => <option key={m} value={m}>{mesAnio(`${m}-15T12:00:00Z`)}</option>)}
          </select></div>
        <div className="f"><label>Se puede votar hasta <Info texto="Después de esta hora ya no se puede votar. La ganadora la anunciáis vosotras desde aquí cuando queráis." /></label>
          <div style={{ display: "flex", gap: 6 }}>
            <input aria-label="Día de cierre" name="fecha" type="date" required defaultValue={cierre.fecha} style={{ flex: 2 }} />
            <input aria-label="Hora de cierre" name="hora" type="time" required defaultValue={cierre.hora} style={{ flex: 1 }} />
          </div></div>

        <div className="f full">
          <label>Libros candidatos <span className="muted">(de 2 a 5)</span></label>
          <div className="vt-panel-cands">
            {filas.map(({ clave, c }, i) => (
              <fieldset className="vt-panel-cand" key={clave}>
                <legend>Candidata {i + 1}</legend>
                <input type="hidden" name="c_id" value={c?.id ?? ""} />
                <input type="hidden" name="c_clave" value={clave} />
                <input aria-label="Título" name="c_titulo" placeholder="Título" defaultValue={c?.titulo} />
                <input aria-label="Autora o autor" name="c_autora" placeholder="Autora / autor" defaultValue={c?.autora} />
                <input aria-label="Páginas" name="c_paginas" type="number" min={1} placeholder="Páginas" defaultValue={c?.paginas} />
                <ImagenInput nombre={`portada_${clave}`} actual={c?.portada_url ?? null} texto="Portada (opcional)" />
                {filas.length > 2 && (
                  <button type="button" className="btn ghost sm" onClick={() => setFilas((x) => x.filter((f) => f.clave !== clave))}>
                    Quitar{c ? " (y sus votos)" : ""}
                  </button>
                )}
              </fieldset>
            ))}
          </div>
          {filas.length < 5 && (
            <button type="button" className="btn ghost sm" style={{ marginTop: 8 }} onClick={() => setFilas((x) => [...x, nueva()])}>+ Añadir candidata</button>
          )}
        </div>
        <div className="pie full"><Guardar>{v ? "Guardar cambios" : "Publicar votación"}</Guardar></div>
      </div>
    </Formulario>
  );
}

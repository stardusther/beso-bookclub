"use client";
import { useEffect, useRef, useState } from "react";
import { Formulario, Guardar } from "@/components/panel/Formulario";
import { escribirInscritas } from "../acciones";

export function Escribir({ actividad, confirmadas, espera }: { actividad: string; confirmadas: number; espera: number }) {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (abierto && ref.current && !ref.current.open) ref.current.showModal();
  }, [abierto]);
  if (!confirmadas && !espera) return null;
  return (
    <>
      <button className="btn" onClick={() => setAbierto(true)}>✉️ Escribir…</button>
      {abierto && (
        <dialog ref={ref} className="drawer-dialogo" aria-labelledby="e-title" onClose={() => setAbierto(false)}>
          <div className="titulo" style={{ marginBottom: 14 }}>
            <h2 className="groovy" id="e-title" style={{ fontSize: 26 }}>Escribir</h2>
            <button className="btn ghost sm" onClick={() => ref.current?.close()} aria-label="Cerrar">✕</button>
          </div>
          <Formulario accion={escribirInscritas} className="form">
            <input type="hidden" name="actividad" value={actividad} />
            <fieldset className="f full" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend style={{ fontWeight: 500, fontSize: 13.5, marginBottom: 6 }}>Para</legend>
              <label className="radio"><input type="radio" name="para" value="confirmadas" defaultChecked /> Confirmadas <span className="muted">({confirmadas})</span></label>
              {espera > 0 && <label className="radio"><input type="radio" name="para" value="espera" /> Lista de espera <span className="muted">({espera})</span></label>}
              {espera > 0 && <label className="radio"><input type="radio" name="para" value="todas" /> Las dos <span className="muted">({confirmadas + espera})</span></label>}
            </fieldset>
            <div className="f full"><label htmlFor="asunto">Asunto</label><input id="asunto" name="asunto" required defaultValue="Info importante sobre la actividad" /></div>
            <div className="f full"><label htmlFor="mensaje">Mensaje</label><textarea id="mensaje" name="mensaje" rows={6} required placeholder="¡Hola! Os escribimos para…" /></div>
            <p className="muted full" style={{ fontSize: 13, margin: 0 }}>Debajo del mensaje irán solos los datos de la actividad (fecha, hora y lugar).</p>
            <div className="pie full"><Guardar pendiente="Enviando…">Enviar</Guardar></div>
          </Formulario>
        </dialog>
      )}
    </>
  );
}

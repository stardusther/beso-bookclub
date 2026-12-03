"use client";
import { useState } from "react";
import { Inscripcion } from "./Actividades";
import type { ActividadPublica } from "@/lib/tipos";

/** Botón suelto que abre el formulario de inscripción de una actividad. */
export function Inscribirse({ actividad, texto }: { actividad: ActividadPublica; texto: string }) {
  const [abierto, setAbierto] = useState(false);
  const lleno = actividad.ocupadas >= actividad.aforo;
  if (lleno && !actividad.lista_espera) return <button className="btn sm" disabled>Completo</button>;
  return (
    <>
      <button className="btn sm" onClick={() => setAbierto(true)}>{lleno ? "Lista de espera" : texto}</button>
      {abierto && <Inscripcion actividad={actividad} cerrar={() => setAbierto(false)} />}
    </>
  );
}

"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import type { Estado } from "@/app/panel/(app)/acciones";

/** Formulario del panel: muestra el error que devuelva la acción, si lo hay. */
export function Formulario({ accion, children, className }: {
  accion: (e: Estado, f: FormData) => Promise<Estado>;
  children: React.ReactNode;
  className?: string;
}) {
  const [estado, enviar] = useActionState(accion, null);
  return (
    <form action={enviar} className={className}>
      {children}
      {estado?.error && <p className="error full" role="alert">{estado.error}</p>}
    </form>
  );
}

export function Guardar({ children = "Guardar", pendiente = "Guardando…", name, value, className = "btn", confirmar }: {
  children?: React.ReactNode; pendiente?: string; name?: string; value?: string; className?: string; confirmar?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button className={className} disabled={pending} name={name} value={value}
      onClick={(e) => { if (confirmar && !confirm(confirmar)) e.preventDefault(); }}>
      {pending ? pendiente : children}
    </button>
  );
}

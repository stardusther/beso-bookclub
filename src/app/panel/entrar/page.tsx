"use client";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { pedirEnlace, type EstadoEntrar } from "./accion";

function Formulario() {
  const [estado, accion, enviando] = useActionState<EstadoEntrar, FormData>(pedirEnlace, { enviado: false });
  const error = useSearchParams().get("error");
  return estado.enviado ? (
    <>
      <p style={{ fontSize: 40, margin: 0 }}>💌</p>
      <p><b>Mira tu email.</b><br />Si es un email de organizadora, te acaba de llegar un enlace para entrar. Caduca en una hora.</p>
    </>
  ) : (
    <form action={accion}>
      <input type="email" name="email" required placeholder="tu email de organizadora" aria-label="Email" autoComplete="email" />
      {(estado.error || error) && (
        <p className="error" role="alert">
          {estado.error ?? (error === "no-autorizada" ? "Ese email no está en la lista de organizadoras." : "El enlace ha caducado o ya se usó. Pide otro.")}
        </p>
      )}
      <button className="btn" disabled={enviando}>{enviando ? "Enviando…" : "Enviarme el enlace para entrar"}</button>
      <small>Sin contraseñas: te llega un enlace al email.</small>
    </form>
  );
}

export default function Entrar() {
  return (
    <main className="login">
      <div className="login-card">
        <h1 className="groovy">BESO</h1>
        <p>Panel de organizadoras</p>
        <Suspense><Formulario /></Suspense>
      </div>
    </main>
  );
}

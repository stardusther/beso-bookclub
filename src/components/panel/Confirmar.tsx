"use client";

/** Botón de envío que pide confirmación antes de algo que no se puede deshacer. */
export function BotonConfirmar({ children, pregunta, className = "btn ghost sm" }: { children: React.ReactNode; pregunta: string; className?: string }) {
  return (
    <button className={className} onClick={(e) => { if (!confirm(pregunta)) e.preventDefault(); }}>
      {children}
    </button>
  );
}

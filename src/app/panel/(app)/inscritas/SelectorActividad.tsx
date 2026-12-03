"use client";
import { useRouter } from "next/navigation";

export function SelectorActividad({ actual, opciones }: { actual: string; opciones: { id: string; texto: string }[] }) {
  const router = useRouter();
  return (
    <div className="f" style={{ maxWidth: 480, marginBottom: 14 }}>
      <label htmlFor="sel-ev">Actividad</label>
      <select id="sel-ev" value={actual} onChange={(e) => router.push(`/panel/inscritas?actividad=${e.target.value}`)}>
        {opciones.map((o) => <option key={o.id} value={o.id}>{o.texto}</option>)}
      </select>
    </div>
  );
}

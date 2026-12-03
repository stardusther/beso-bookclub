"use client";
import { useState } from "react";
import type { Tienda } from "@/lib/tipos";

export function Tiendas({ tiendas }: { tiendas: Tienda[] }) {
  const [abierto, setAbierto] = useState(false);
  if (!tiendas.length) return null;
  return (
    <>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="btn ghost" aria-expanded={abierto} aria-controls="tiendas" onClick={() => setAbierto(!abierto)}>
          Dónde comprarlo en Granada
        </button>
      </div>
      <div className={`tiendas ${abierto ? "open" : ""}`} id="tiendas">
        <b>Dónde conseguirlo en Granada</b>
        <ul>
          {tiendas.map((t) => (
            <li key={t.nombre}>
              {t.url ? <a href={t.url} target="_blank" rel="noopener noreferrer">{t.nombre}</a> : <b>{t.nombre}</b>}
              {t.nota && <> · {t.nota}</>}
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

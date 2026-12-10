"use client";
import { useActionState } from "react";
import { unirseClub, type ResultadoClub } from "@/app/acciones";

export function Unete() {
  const [res, accion, enviando] = useActionState<ResultadoClub | null, FormData>(unirseClub, null);
  return (
    <div className="news">
      <div>
        <h3 className="groovy">Únete a BESO</h3>
        <p>Hazte del club: te añadimos a los grupos donde comentamos el libro cada domingo y, si quieres, te mandamos por email la agenda del mes y cada número de la revista.</p>
      </div>
      {res?.ok ? (
        <div className="gracias"><span className="beso-sello" aria-hidden="true">💋</span><p>¡Ya eres de BESO, {res.nombre}! Te escribimos por Instagram para añadirte a los grupos.</p></div>
      ) : (
        <form action={accion} className="campos">
          <input type="text" name="web" tabIndex={-1} autoComplete="off" className="sr-only" aria-hidden="true" />
          <input name="nombre" required placeholder="Tu nombre" autoComplete="given-name" aria-label="Nombre" />
          <input name="email" type="email" required placeholder="tu@email.com" autoComplete="email" aria-label="Email" />
          <input name="instagram" required placeholder="@tu instagram" aria-label="Instagram" autoCapitalize="none" />
          <label className="check"><input type="checkbox" name="agenda" defaultChecked /> Quiero recibir por email la agenda y la revista</label>
          <label className="check"><input type="checkbox" name="privacidad" required /> <span>Acepto la <a href="/privacidad" target="_blank" style={{ color: "#fff" }}>política de privacidad</a></span></label>
          {res && !res.ok && <p className="error" role="alert">{res.error}</p>}
          <button className="btn" disabled={enviando}>{enviando ? "Un momento…" : "Unirme al club"}</button>
        </form>
      )}
    </div>
  );
}

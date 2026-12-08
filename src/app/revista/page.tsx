import Link from "next/link";
import { connection } from "next/server";
import { revistas } from "@/lib/datos";
import { mesAnio } from "@/lib/fechas";

export const metadata = { title: "BESO Magazine · Todos los números · BESO bookclub" };

export default async function Hemeroteca() {
  await connection();
  const numeros = await revistas();

  return (
    <div className="wrap">
      <div className="sec-head">
        <div><span className="eyebrow cond">Hemeroteca</span><h1 className="groovy">BESO Magazine</h1></div>
        <p>Reseñas, horóscopo lector, entrevistas y todo lo que pasa en el club.</p>
      </div>
      {numeros.length === 0 ? (
        <p className="muted">Muy pronto, el primer número.</p>
      ) : (
        <div className="hemeroteca">
          {numeros.map((m) => (
            <Link key={m.id} href={`/revista/${m.numero}`} className="hm-numero">
              {m.portada_url
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={m.portada_url} alt={`Portada de BESO Magazine #${m.numero}`} loading="lazy" />
                : <div className="hm-sin-portada"><span className="groovy">BESO</span><span className="script">magazine</span></div>}
              <span className="cond hm-mes">#{m.numero} · {mesAnio(m.created_at)}</span>
              <span className="hm-titulo">{m.titulo}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

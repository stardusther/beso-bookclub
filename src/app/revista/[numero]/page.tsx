import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { DescargarRevista, LectorRevista } from "@/components/LectorRevista";
import { revista } from "@/lib/datos";
import { mesAnio } from "@/lib/fechas";

type Props = { params: Promise<{ numero: string }> };

export async function generateMetadata({ params }: Props) {
  const m = await revista(Number((await params).numero));
  if (!m) return { title: "BESO Magazine · BESO bookclub" };
  return {
    title: `BESO Magazine #${m.numero} · ${m.titulo} · BESO bookclub`,
    openGraph: m.portada_url ? { images: [m.portada_url] } : undefined,
  };
}

export default async function NumeroRevista({ params }: Props) {
  await connection();
  const m = await revista(Number((await params).numero));
  if (!m) notFound();

  return (
    <div className="wrap">
      <div className="lr-cab">
        <div>
          <span className="eyebrow cond">Número {m.numero} · {mesAnio(m.created_at)}</span>
          <h1 className="groovy">BESO Magazine</h1>
          <p className="lr-titulo">{m.titulo}</p>
        </div>
        <div className="lr-acciones">
          <DescargarRevista numero={m.numero} enlace={m.enlace} />
          <Link className="btn ghost" href="/revista">Todos los números</Link>
        </div>
      </div>

      {m.paginas.length > 0 ? (
        <LectorRevista numero={m.numero} titulo={`BESO Magazine #${m.numero}`} paginas={m.paginas} />
      ) : (
        // Números de antes del lector: solo portada y enlace.
        <div className="lr-solo-portada">
          {m.portada_url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={m.portada_url} alt={`Portada de BESO Magazine #${m.numero}`} />
            : null}
          <p>Este número se lee en su enlace: pulsa «Descargar PDF».</p>
        </div>
      )}
    </div>
  );
}

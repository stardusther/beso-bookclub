import Link from "next/link";
import { connection } from "next/server";
import { supabasePublico } from "@/lib/supabase/server";

export const metadata = { title: "Baja de la agenda · BESO bookclub", robots: { index: false } };

export default async function Baja({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ si?: string }> }) {
  await connection();
  const { token } = await params;
  const { si } = await searchParams;
  let hecho = false;
  if (si && /^[0-9a-f-]{36}$/i.test(token)) {
    const { data } = await supabasePublico().rpc("baja_agenda", { p_token: token });
    hecho = Boolean(data);
  }
  return (
    <main className="pagina-simple">
      <div className="tarjeta">
        {hecho ? (
          <><h1>Hecho</h1><p>Ya no te mandaremos la agenda ni la revista por email. Sigues siendo parte del club 💋</p><Link className="btn" href="/">Volver a la web</Link></>
        ) : si ? (
          <><h1>Ups</h1><p>Este enlace no es válido. Escríbenos por Instagram y lo arreglamos.</p></>
        ) : (
          <><h1>¿Dejar de recibir nuestros emails?</h1><p>Seguirás en el club; solo dejarás de recibir la agenda y los avisos de la revista.</p>
            <a className="btn" href={`/baja/${token}?si=1`}>Sí, darme de baja</a></>
        )}
      </div>
    </main>
  );
}

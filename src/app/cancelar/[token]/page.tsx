import Link from "next/link";
import { connection } from "next/server";
import { supabasePublico } from "@/lib/supabase/server";
import { FECHA_POR_CONCRETAR, fechaLarga, hora } from "@/lib/fechas";
import { cancelarPlaza } from "./accion";

export const metadata = { title: "Liberar mi plaza · BESO bookclub", robots: { index: false } };

export default async function Cancelar({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ hecho?: string }> }) {
  await connection();
  const { token } = await params;
  const { hecho } = await searchParams;
  const valido = /^[0-9a-f-]{36}$/i.test(token);
  const { data } = valido
    ? await supabasePublico().rpc("ver_inscripcion", { p_token: token }).maybeSingle<{ nombre: string; estado: string; titulo: string; inicio: string; lugar: string }>()
    : { data: null };

  return (
    <main className="pagina-simple">
      <div className="tarjeta">
        {!data ? (
          <><h1>Ups</h1><p>Este enlace no es válido. Si necesitas ayuda, escríbenos por Instagram.</p></>
        ) : data.estado === "cancelada" || hecho ? (
          <><h1>Plaza liberada</h1><p>Gracias por avisar, {data.nombre}. ¡Te esperamos en la próxima! 💋</p><Link className="btn" href="/#actividades">Ver otras actividades</Link></>
        ) : (
          <>
            <h1>¿Liberas tu plaza?</h1>
            <p><b>{data.titulo}</b><br />{new Date(data.inicio).getTime() === new Date(FECHA_POR_CONCRETAR).getTime() ? "Fecha por concretar" : `${fechaLarga(data.inicio)} · ${hora(data.inicio)}`}<br />{data.lugar}</p>
            <p className="muted">{data.estado === "espera" ? "Saldrás de la lista de espera." : "Se la daremos a la primera persona de la lista de espera."}</p>
            <form action={cancelarPlaza}>
              <input type="hidden" name="token" value={token} />
              <button className="btn">Sí, liberar mi plaza</button>
            </form>
            <p><Link href="/" className="muted">No, mantenerla</Link></p>
          </>
        )}
      </div>
    </main>
  );
}

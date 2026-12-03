import Link from "next/link";
import { organizadora } from "@/lib/panel";
import { cuando, fechaCorta, mesActual } from "@/lib/fechas";
import type { ActividadPublica } from "@/lib/tipos";

export default async function Resumen() {
  const { sb } = await organizadora();
  const ahora = new Date().toISOString();
  const [{ data: acts }, { count: miembros }, { count: nuevas }, { data: libro }] = await Promise.all([
    sb.from("actividades_publicas").select("*").gte("inicio", ahora).order("inicio").limit(6).returns<ActividadPublica[]>(),
    sb.from("miembros").select("*", { count: "exact", head: true }),
    sb.from("miembros").select("*", { count: "exact", head: true }).eq("anadida_grupo", false),
    sb.from("libros").select("titulo").eq("mes", mesActual()).maybeSingle(),
  ]);
  const prox = acts?.find((a) => !a.fecha_por_concretar);
  const esperando = (acts ?? []).filter((a) => a.en_espera > 0);

  return (
    <>
      <div className="titulo"><h2 className="groovy">¡Hola! 💋</h2><Link className="btn" href="/panel/actividades/nueva">+ Nueva actividad</Link></div>
      <div className="kpis">
        <div className="card kpi"><b>{prox ? fechaCorta(prox.inicio) : "—"}</b><span>{prox ? `Próxima: ${prox.titulo}` : "No hay actividades próximas"}</span></div>
        <div className="card kpi"><b>{(acts ?? []).reduce((s, a) => s + a.ocupadas, 0)}</b><span>plazas reservadas en las próximas actividades</span></div>
        <div className="card kpi"><b>{miembros ?? 0}</b><span>miembros del club</span></div>
      </div>
      <div className="card">
        <h3>Pendiente</h3>
        <ul className="muted" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.8 }}>
          {!libro && <li><Link href="/panel/libro">Falta poner el libro de este mes</Link></li>}
          {(nuevas ?? 0) > 0 && <li><Link href="/panel/miembros?filtro=pendientes">{nuevas} {nuevas === 1 ? "persona nueva" : "personas nuevas"} por añadir a los grupos</Link></li>}
          {esperando.map((a) => (
            <li key={a.id}><Link href={`/panel/inscritas?actividad=${a.id}`}>«{a.titulo}»: {a.en_espera} en lista de espera</Link></li>
          ))}
          {(acts ?? []).slice(0, 3).map((a) => (
            <li key={a.id + "r"}>{cuando(a, true)} · {a.titulo} · {a.ocupadas}/{a.aforo} plazas</li>
          ))}
          {libro && !nuevas && !esperando.length && !acts?.length && <li>Todo al día ✨</li>}
        </ul>
      </div>
    </>
  );
}

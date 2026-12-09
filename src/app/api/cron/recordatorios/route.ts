import { NextResponse, type NextRequest } from "next/server";
import { supabaseSistema } from "@/lib/supabase/server";
import { enviarVarios } from "@/lib/email";
import { localDesdeIso } from "@/lib/fechas";
import { emailRecordatorio, type ActividadEmail } from "@/lib/plantillas";
import { avisarOrganizadoras, cerrarVotacionesVencidas } from "@/lib/votaciones";
import { limpiarCola, procesarCola } from "@/lib/cola";

// Mandar la cola de emails puede tardar (cientos de emails de cinco en cinco).
export const maxDuration = 300;

/**
 * Se ejecuta una vez al día (vercel.json). Manda el recordatorio a las confirmadas
 * de las actividades de mañana (o de hoy, si se crearon tarde y aún no se avisó).
 * También borra las inscripciones de actividades de hace más de 12 meses
 * (lo que dice /privacidad) y mantiene despierta la base de datos del plan gratuito.
 * Y cierra las votaciones vencidas, por si nadie ha entrado en la web desde el cierre.
 * Al final manda lo que quepa hoy de la cola de envíos grandes (agenda, revista; ver lib/cola.ts).
 */
export async function GET(req: NextRequest) {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || req.headers.get("authorization") !== `Bearer ${secreto}`) {
    return new NextResponse("No autorizada", { status: 401 });
  }
  const sb = supabaseSistema();
  const ahora = new Date();
  const manana = localDesdeIso(new Date(ahora.getTime() + 864e5).toISOString()).fecha;
  const { data: acts, error } = await sb.from("actividades")
    .select("id, titulo, inicio, fin, lugar, precio, precio_voluntad, nota, fecha_por_concretar")
    .eq("recordatorio", true).eq("publicada", true).eq("fecha_por_concretar", false).is("recordatorio_enviado_at", null)
    .gt("inicio", ahora.toISOString()).lt("inicio", new Date(ahora.getTime() + 2 * 864e5).toISOString());
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const resumen: Record<string, number> = {};
  for (const a of (acts ?? []) as ActividadEmail[]) {
    if (localDesdeIso(a.inicio).fecha > manana) continue; // pasado mañana: mañana le toca
    // Se marca antes de enviar: si algo falla a medias, mejor no mandar dos veces.
    await sb.from("actividades").update({ recordatorio_enviado_at: ahora.toISOString() }).eq("id", a.id);
    const { data: lista } = await sb.from("inscripciones").select("nombre, email, token").eq("actividad_id", a.id).eq("estado", "confirmada");
    resumen[a.titulo] = await enviarVarios((lista ?? []).map((i) => ({ para: { email: i.email, nombre: i.nombre }, ...emailRecordatorio(i.nombre, a, i.token) })));
  }

  const haceUnAno = new Date(ahora);
  haceUnAno.setFullYear(haceUnAno.getFullYear() - 1);
  const { data: viejas } = await sb.from("actividades").select("id").lt("inicio", haceUnAno.toISOString());
  let borradas = 0;
  if (viejas?.length) {
    const { count } = await sb.from("inscripciones").delete({ count: "exact" }).in("actividad_id", viejas.map((v) => v.id));
    borradas = count ?? 0;
  }
  const cierres = await cerrarVotacionesVencidas();
  await avisarOrganizadoras(cierres);
  // Lo último: así los recordatorios de mañana y los avisos salen antes y la cola usa lo que sobre.
  const cola = await procesarCola();
  await limpiarCola();
  return NextResponse.json({ ok: true, enviados: resumen, inscripciones_borradas: borradas, votaciones_cerradas: cierres, cola });
}

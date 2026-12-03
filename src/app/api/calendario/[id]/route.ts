import { supabasePublico } from "@/lib/supabase/server";

const ics = (d: string) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const escapar = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

/** Archivo .ics para «Añadir a mi calendario» (funciona en iPhone, Android y Outlook). */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: a } = await supabasePublico().from("actividades_publicas").select("id, titulo, inicio, fin, lugar, nota, fecha_por_concretar").eq("id", id).maybeSingle();
  if (!a) return new Response("No encontrada", { status: 404 });
  if (a.fecha_por_concretar) return new Response("Esta actividad aún no tiene fecha", { status: 404 });
  const fin = a.fin ?? new Date(new Date(a.inicio).getTime() + 2 * 3600_000).toISOString();
  const cuerpo = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BESO bookclub//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${a.id}@besobookclub`, `DTSTAMP:${ics(new Date().toISOString())}`,
    `DTSTART:${ics(a.inicio)}`, `DTEND:${ics(fin)}`,
    `SUMMARY:${escapar("BESO · " + a.titulo)}`, `LOCATION:${escapar(a.lugar)}`,
    a.nota ? `DESCRIPTION:${escapar(a.nota)}` : "",
    "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", "DESCRIPTION:BESO bookclub", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].filter(Boolean).join("\r\n");
  return new Response(cuerpo, {
    headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": `attachment; filename="beso-${a.id.slice(0, 8)}.ics"` },
  });
}

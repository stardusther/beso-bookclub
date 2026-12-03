import "server-only";
import { supabaseSistema } from "./supabase/server";
import { enviarVarios } from "./email";
import { emailPromovida, type ActividadEmail } from "./plantillas";

/** Avisa por email a quienes acaban de pasar de la lista de espera a confirmadas. */
export async function avisarPromovidas(ids: string[]) {
  if (!ids.length) return;
  const { data } = await supabaseSistema()
    .from("inscripciones")
    .select("nombre, email, token, actividades(id, titulo, inicio, fin, lugar, precio, precio_voluntad, nota, fecha_por_concretar)")
    .in("id", ids)
    .returns<{ nombre: string; email: string; token: string; actividades: ActividadEmail }[]>();
  await enviarVarios((data ?? []).map((i) => ({ para: { email: i.email, nombre: i.nombre }, ...emailPromovida(i.nombre, i.actividades, i.token) })));
}

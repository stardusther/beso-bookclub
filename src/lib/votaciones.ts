import "server-only";
import { supabaseSistema } from "./supabase/server";
import { enviarVarios } from "./email";
import { emailVotacionCerrada } from "./plantillas";

/** Lo que devuelve `cerrar_votaciones_vencidas()`: una fila por votación que se acaba de cerrar. */
export type Cierre = { votacion_id: string; mes: string; ganadora: string | null; votos: number; empatadas: string[] | null };

/**
 * Cierra las votaciones cuyo plazo ha pasado: gana sola la más votada y pasa a ser el libro de ese mes.
 * Con empate (o sin votos) no se anuncia: se avisa a las organizadoras para que elijan.
 * Cada votación se revisa una sola vez, así que se puede llamar en cada visita sin miedo.
 */
export async function cerrarVotacionesVencidas(): Promise<Cierre[]> {
  const { data, error } = await supabaseSistema().rpc("cerrar_votaciones_vencidas");
  if (error) {
    console.error(error);
    return [];
  }
  return (data ?? []) as Cierre[];
}

/** Email a todas las organizadoras con el resultado de cada votación cerrada. */
export async function avisarOrganizadoras(cierres: Cierre[]) {
  if (!cierres.length) return 0;
  const { data: orgs, error } = await supabaseSistema().from("organizadoras").select("email, nombre");
  if (error) console.error(error);
  if (!orgs?.length) return 0;
  const emails = cierres.flatMap((cierre) => {
    const { asunto, html } = emailVotacionCerrada(cierre);
    return orgs.map((org) => ({ para: { email: org.email, nombre: org.nombre }, asunto, html }));
  });
  return enviarVarios(emails);
}

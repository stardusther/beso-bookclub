import "server-only";
import { redirect } from "next/navigation";
import { supabaseServidor } from "./supabase/server";

/**
 * Para cada página y acción del panel: comprueba la sesión y que el email
 * esté en la lista de organizadoras. Devuelve el cliente con su sesión (RLS).
 */
export async function organizadora() {
  const sb = await supabaseServidor();
  const { data } = await sb.auth.getClaims();
  if (!data?.claims) redirect("/panel/entrar");
  const { data: ok } = await sb.rpc("es_organizadora");
  if (!ok) redirect("/panel/entrar?error=no-autorizada");
  return { sb, email: String(data.claims.email ?? "") };
}

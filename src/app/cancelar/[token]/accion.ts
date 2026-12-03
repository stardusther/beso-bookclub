"use server";
import { redirect } from "next/navigation";
import { supabasePublico } from "@/lib/supabase/server";
import { avisarPromovidas } from "@/lib/avisos";

export async function cancelarPlaza(form: FormData) {
  const token = String(form.get("token") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(token)) redirect("/");
  const { data, error } = await supabasePublico().rpc("cancelar_inscripcion", { p_token: token });
  if (error) console.error("[cancelar]", error);
  await avisarPromovidas((data ?? []).map((r: { promovida_id: string }) => r.promovida_id));
  redirect(`/cancelar/${token}?hecho=1`);
}

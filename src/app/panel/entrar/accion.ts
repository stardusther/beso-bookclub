"use server";
import { z } from "zod";
import { supabaseServidor, supabaseSistema } from "@/lib/supabase/server";

export type EstadoEntrar = { enviado: boolean; error?: string };

export async function pedirEnlace(_: unknown, form: FormData): Promise<EstadoEntrar> {
  const p = z.email().safeParse(String(form.get("email") ?? "").trim().toLowerCase());
  if (!p.success) return { enviado: false, error: "Revisa el email" };
  // Solo mandamos enlace a emails de organizadoras, pero respondemos igual
  // para no desvelar quién lo es.
  const { data } = await supabaseSistema().from("organizadoras").select("email").eq("email", p.data).maybeSingle();
  if (data) {
    const sb = await supabaseServidor();
    const { error } = await sb.auth.signInWithOtp({
      email: p.data,
      options: { emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/panel/auth/confirmar`, shouldCreateUser: true },
    });
    if (error) {
      console.error("[entrar]", error);
      return { enviado: false, error: error.status === 429 ? "Espera un minuto antes de pedir otro enlace." : "No se pudo enviar el enlace. Prueba otra vez." };
    }
  }
  return { enviado: true };
}

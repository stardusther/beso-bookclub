"use server";
import { after } from "next/server";
import { z } from "zod";
import { supabasePublico, supabaseSistema } from "@/lib/supabase/server";

export type EstadoEntrar = { enviado: boolean; error?: string };

/**
 * Pide el enlace para entrar al panel. Solo se manda a emails de organizadoras, pero se
 * responde siempre lo mismo y a la vez (el envío va después de responder), para que nadie
 * pueda averiguar con este formulario quién es organizadora.
 */
export async function pedirEnlace(_: unknown, form: FormData): Promise<EstadoEntrar> {
  const p = z.email().safeParse(String(form.get("email") ?? "").trim().toLowerCase());
  if (!p.success) return { enviado: false, error: "Revisa el email" };
  const email = p.data;
  after(() => mandarEnlace(email));
  return { enviado: true };
}

async function mandarEnlace(email: string) {
  const sistema = supabaseSistema();
  const { data: esOrganizadora } = await sistema.from("organizadoras").select("email").eq("email", email).maybeSingle();
  if (!esOrganizadora) return;

  // El registro libre está cerrado (nadie puede crearse una cuenta por su cuenta), así que la
  // primera vez se la creamos nosotras. Si ya existe, Supabase da un error que no importa.
  await sistema.auth.admin.createUser({ email, email_confirm: true });

  const { error } = await supabasePublico().auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/panel/auth/confirmar`, shouldCreateUser: false },
  });
  if (error) console.error("[entrar]", error.status, error.message);
}

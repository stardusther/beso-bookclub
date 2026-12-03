import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseServidor } from "@/lib/supabase/server";

/** Destino del enlace mágico: crea la sesión y entra al panel. */
export async function GET(req: NextRequest) {
  const u = req.nextUrl;
  const sb = await supabaseServidor();
  const code = u.searchParams.get("code");
  const tokenHash = u.searchParams.get("token_hash");
  const type = u.searchParams.get("type") as EmailOtpType | null;
  const { error } = code
    ? await sb.auth.exchangeCodeForSession(code)
    : tokenHash && type
      ? await sb.auth.verifyOtp({ token_hash: tokenHash, type })
      : { error: new Error("sin código") };
  return NextResponse.redirect(new URL(error ? "/panel/entrar?error=enlace" : "/panel", u.origin));
}

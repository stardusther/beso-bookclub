import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const PUBLISHABLE = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

/** Cliente con la sesión de quien navega (anónima o organizadora). Respeta RLS. */
export async function supabaseServidor() {
  const cookieStore = await cookies();
  return createServerClient(URL, PUBLISHABLE, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (lista) => {
        try {
          lista.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Desde un Server Component no se pueden escribir cookies; el proxy las refresca.
        }
      },
    },
  });
}

/** Cliente sin sesión: para lecturas públicas. */
export function supabasePublico() {
  return createPlainClient(URL, PUBLISHABLE, { auth: { persistSession: false } });
}

/**
 * Como `supabasePublico`, pero sin la memoria de Next: dentro de una misma petición, Next
 * reutiliza la respuesta de una lectura que ya se hizo. Sirve para volver a leer algo que
 * acaba de cambiar. Next no reutiliza las lecturas que llevan su propia señal de cancelación.
 */
export function supabasePublicoSinMemoria() {
  return createPlainClient(URL, PUBLISHABLE, {
    auth: { persistSession: false },
    global: { fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? new AbortController().signal }) },
  });
}

/**
 * Cliente con la clave secreta: salta RLS. SOLO para tareas del servidor que no
 * vienen de una persona (enviar emails, cron). Nunca exponer al navegador.
 */
export function supabaseSistema() {
  return createPlainClient(URL, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
}

"use client";
import { useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Muestra el mensaje ?ok=… que dejan las acciones al guardar y lo quita de la URL a los 3 s. */
export function Aviso() {
  const params = useSearchParams();
  const router = useRouter();
  const ruta = usePathname();
  const ok = params.get("ok");
  useEffect(() => {
    if (!ok) return;
    const t = setTimeout(() => {
      const resto = new URLSearchParams(params);
      resto.delete("ok");
      router.replace(resto.size ? `${ruta}?${resto}` : ruta, { scroll: false });
    }, 3000);
    return () => clearTimeout(t);
  }, [ok, params, router, ruta]);
  return <div className={`toast ${ok ? "on" : ""}`} role="status" aria-live="polite">{ok ? `✓ ${ok}` : ""}</div>;
}

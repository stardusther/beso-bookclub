import Link from "next/link";
import { Suspense } from "react";
import { Navegacion } from "@/components/panel/Navegacion";
import { Aviso } from "@/components/panel/Aviso";
import { organizadora } from "@/lib/panel";
import { salir } from "./acciones";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { email } = await organizadora();
  return (
    <div className="app">
      <aside>
        <div className="marca groovy">BESO<small>panel</small></div>
        <Navegacion />
        <div className="ver">
          <Link href="/" target="_blank">Ver la web pública →</Link>
          <form action={salir} style={{ marginTop: 14 }}>
            <small style={{ display: "block", opacity: 0.7, wordBreak: "break-all" }}>{email}</small>
            <button className="enlace-salir">Salir</button>
          </form>
        </div>
      </aside>
      <main>{children}</main>
      <Suspense><Aviso /></Suspense>
    </div>
  );
}

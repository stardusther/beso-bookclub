import Link from "next/link";
import { LogoLabios } from "@/components/Logo";

/** Cabecera sencilla para la hemeroteca y el lector de la revista. */
export default function RevistaLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header>
        <div className="wrap nav">
          <Link href="/" className="logo" aria-label="BESO bookclub, inicio">
            <LogoLabios />
            <span className="cond" style={{ fontSize: 13 }}>bookclub</span>
          </Link>
          <Link className="btn ghost sm" href="/">Volver a la web</Link>
        </div>
      </header>
      <main className="revista-pag">{children}</main>
    </>
  );
}

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const SECCIONES = [
  { href: "/panel", texto: "Resumen" },
  { href: "/panel/libro", texto: "Libro del mes" },
  { href: "/panel/actividades", texto: "Actividades" },
  { href: "/panel/votacion", texto: "Votación" },
  { href: "/panel/inscritas", texto: "Inscritas" },
  { href: "/panel/miembros", texto: "Miembros" },
  { href: "/panel/agenda", texto: "Agenda email" },
  { href: "/panel/magazine", texto: "Magazine" },
  { href: "/panel/portada", texto: "Fotos de portada" },
  { href: "/panel/organizadoras", texto: "Organizadoras" },
];

const activa = (ruta: string, href: string) => (href === "/panel" ? ruta === "/panel" : ruta.startsWith(href));

/**
 * Lateral del panel. En el ordenador es la columna de la izquierda. En el móvil es una barra arriba
 * con la sección actual y un botón «Menú» que despliega todas las secciones (sin scroll de lado).
 * `children` es lo de abajo del menú: «Ver la web pública» y «Salir».
 */
export function Lateral({ children }: { children: React.ReactNode }) {
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  const actual = SECCIONES.find((s) => activa(ruta, s.href))?.texto ?? "";

  return (
    <aside className={abierto ? "abierto" : undefined}>
      <div className="lateral-cab">
        <div className="marca groovy">BESO<small>panel</small></div>
        <span className="seccion-actual">{actual}</span>
        <button type="button" className="menu-btn" aria-expanded={abierto} aria-controls="menu-panel" onClick={() => setAbierto(!abierto)}>
          {abierto ? "Cerrar" : "Menú"}
        </button>
      </div>
      <div className="menu-cuerpo" id="menu-panel">
        <nav aria-label="Secciones del panel">
          {SECCIONES.map((s) => {
            const on = activa(ruta, s.href);
            return (
              <Link key={s.href} href={s.href} className={on ? "on" : ""} aria-current={on ? "page" : undefined} onClick={() => setAbierto(false)}>
                {s.texto}
              </Link>
            );
          })}
        </nav>
        {children}
      </div>
    </aside>
  );
}

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const SECCIONES = [
  { href: "/panel", icono: "🏠", texto: "Resumen" },
  { href: "/panel/libro", icono: "📖", texto: "Libro del mes", corto: "Libro" },
  { href: "/panel/actividades", icono: "📅", texto: "Actividades" },
  { href: "/panel/votacion", icono: "🗳️", texto: "Votación", corto: "Votar" },
  { href: "/panel/inscritas", icono: "💋", texto: "Inscritas" },
  { href: "/panel/miembros", icono: "👯", texto: "Miembros" },
  { href: "/panel/agenda", icono: "✉️", texto: "Agenda email", corto: "Agenda" },
  { href: "/panel/magazine", icono: "📰", texto: "Magazine" },
  { href: "/panel/organizadoras", icono: "🔑", texto: "Organizadoras", corto: "Acceso" },
];

export function Navegacion() {
  const ruta = usePathname();
  return (
    <nav aria-label="Secciones del panel">
      {SECCIONES.map((s) => {
        const activa = s.href === "/panel" ? ruta === "/panel" : ruta.startsWith(s.href);
        return (
          <Link key={s.href} href={s.href} className={activa ? "on" : ""} aria-current={activa ? "page" : undefined}>
            <span aria-hidden="true">{s.icono}</span> <span className="largo">{s.texto}</span>
            <span className="corto">{"corto" in s ? s.corto : s.texto}</span>
          </Link>
        );
      })}
    </nav>
  );
}

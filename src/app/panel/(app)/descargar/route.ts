import { NextResponse, type NextRequest } from "next/server";
import { supabaseServidor } from "@/lib/supabase/server";

const celda = (v: unknown) => {
  const s = String(v ?? "");
  // Evita que Excel ejecute fórmulas metidas en un nombre (=, +, -, @)
  const seguro = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${seguro.replace(/"/g, '""')}"`;
};

/** Descarga en CSV (se abre con Excel o Google Sheets): inscritas de una actividad o miembros. */
export async function GET(req: NextRequest) {
  const sb = await supabaseServidor();
  const { data: ok } = await sb.rpc("es_organizadora");
  if (!ok) return new NextResponse("No autorizada", { status: 403 });
  const actividad = req.nextUrl.searchParams.get("actividad");
  let filas: unknown[][];
  let nombre: string;
  if (actividad) {
    const { data } = await sb.from("inscripciones").select("nombre, email, estado, created_at")
      .eq("actividad_id", actividad).neq("estado", "cancelada").order("estado").order("created_at");
    filas = [["Nombre", "Email", "Estado", "Apuntada el"],
      ...(data ?? []).map((i) => [i.nombre, i.email, i.estado, new Date(i.created_at).toLocaleString("es-ES", { timeZone: "Europe/Madrid" })])];
    nombre = "inscritas";
  } else {
    const { data } = await sb.from("miembros").select("nombre, email, instagram, quiere_agenda, anadida_grupo, created_at").order("created_at");
    filas = [["Nombre", "Email", "Instagram", "Agenda", "Añadida al grupo", "Desde"],
      ...(data ?? []).map((m) => [m.nombre, m.email, m.instagram, m.quiere_agenda ? "sí" : "no", m.anadida_grupo ? "sí" : "no", new Date(m.created_at).toLocaleDateString("es-ES")])];
    nombre = "miembros";
  }
  const csv = "﻿" + filas.map((f) => f.map(celda).join(";")).join("\r\n");
  return new NextResponse(csv, {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="beso-${nombre}.csv"` },
  });
}

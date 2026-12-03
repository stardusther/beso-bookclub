import Link from "next/link";
import { notFound } from "next/navigation";
import { organizadora } from "@/lib/panel";
import { BotonConfirmar } from "@/components/panel/Confirmar";
import type { Actividad } from "@/lib/tipos";
import { ActividadForm } from "../ActividadForm";
import { borrarActividad } from "../../acciones";

export default async function Editar({ params }: { params: Promise<{ id: string }> }) {
  const { sb } = await organizadora();
  const { id } = await params;
  const { data: a } = await sb.from("actividades").select("*").eq("id", id).maybeSingle<Actividad>();
  if (!a) notFound();
  const { count } = await sb.from("inscripciones").select("*", { count: "exact", head: true }).eq("actividad_id", id).neq("estado", "cancelada");
  return (
    <>
      <div className="titulo"><h2 className="groovy">Editar actividad</h2><Link className="btn ghost" href="/panel/actividades">Volver</Link></div>
      <ActividadForm a={{ ...a, precio: Number(a.precio) }} />
      <form action={borrarActividad} style={{ marginTop: 18 }}>
        <input type="hidden" name="id" value={a.id} />
        <BotonConfirmar pregunta={count ? `Hay ${count} personas apuntadas. Si la borras, se pierde la lista (no se les avisa). Si solo quieres que no se vea, desmarca «Visible en la web». ¿Borrar igualmente?` : "¿Borrar esta actividad?"}>
          Borrar actividad
        </BotonConfirmar>
      </form>
    </>
  );
}

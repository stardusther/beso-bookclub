import Link from "next/link";
import { organizadora } from "@/lib/panel";
import { ActividadForm } from "../ActividadForm";

export default async function Nueva() {
  await organizadora();
  return (
    <>
      <div className="titulo"><h2 className="groovy">Nueva actividad</h2><Link className="btn ghost" href="/panel/actividades">Volver</Link></div>
      <ActividadForm />
    </>
  );
}

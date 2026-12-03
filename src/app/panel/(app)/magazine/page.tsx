import { organizadora } from "@/lib/panel";
import { Formulario, Guardar } from "@/components/panel/Formulario";
import { ImagenInput } from "@/components/panel/ImagenInput";
import type { Magazine } from "@/lib/tipos";
import { guardarMagazine } from "../acciones";

export default async function MagazinePagina() {
  const { sb } = await organizadora();
  const { data: ultima } = await sb.from("magazines").select("*").order("numero", { ascending: false }).limit(1).maybeSingle<Magazine>();

  return (
    <>
      <div className="titulo"><h2 className="groovy">BESO Magazine</h2></div>
      <p className="muted">En la web sale siempre el número más alto. Para publicar uno nuevo, cambia el número; para corregir el actual, deja el mismo.</p>
      <Formulario accion={guardarMagazine} className="card">
        <div className="form">
          <div className="f"><label htmlFor="numero">Número</label><input id="numero" name="numero" type="number" min={1} required defaultValue={ultima?.numero ?? 1} /></div>
          <div className="f"><label htmlFor="titulo">Título del número</label><input id="titulo" name="titulo" required defaultValue={ultima?.titulo} placeholder="Especial Navidad" /></div>
          <div className="f full"><label htmlFor="enlace">Enlace a la revista</label><input id="enlace" name="enlace" type="url" required defaultValue={ultima?.enlace} placeholder="https://…" /><span className="ayuda">PDF en Drive, Canva, Issuu… lo que uséis</span></div>
          <div className="f full"><label>Portada</label><ImagenInput nombre="portada" actual={ultima?.portada_url ?? null} texto="Elige la portada" /></div>
          <div className="pie full"><Guardar /></div>
        </div>
      </Formulario>
    </>
  );
}

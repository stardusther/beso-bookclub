import { organizadora } from "@/lib/panel";
import { Formulario, Guardar } from "@/components/panel/Formulario";
import { ImagenInput } from "@/components/panel/ImagenInput";
import type { FotoPortada } from "@/lib/tipos";
import { guardarFotosPortada } from "../acciones";

const POLAROIDS = [
  { posicion: 1, nombre: "Polaroid de la izquierda" },
  { posicion: 2, nombre: "Polaroid de la derecha" },
] as const;

export default async function FotosPortadaPagina() {
  const { sb } = await organizadora();
  const { data } = await sb.from("fotos_portada").select("posicion, url").returns<FotoPortada[]>();
  const fotos = new Map((data ?? []).map((f) => [f.posicion, f]));

  return (
    <>
      <div className="titulo"><h2 className="groovy">Fotos de la portada</h2></div>
      <p className="muted">Son las dos polaroids de arriba del todo de la web. La tercera, la del clip, es siempre la portada del libro del mes. Si quitas una foto, sale un recuadro de color.</p>
      <Formulario accion={guardarFotosPortada} className="card">
        <div className="form">
          {POLAROIDS.map(({ posicion, nombre }) => {
            const foto = fotos.get(posicion);
            return (
              <div className="f" key={posicion}>
                <label>{nombre}</label>
                <ImagenInput nombre={`foto_${posicion}`} actual={foto?.url ?? null} texto="Elige una foto" />
              </div>
            );
          })}
          <div className="pie full"><Guardar /></div>
        </div>
      </Formulario>
    </>
  );
}

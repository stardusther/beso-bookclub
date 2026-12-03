"use client";
import { Info } from "@/components/panel/Info";
import { useState } from "react";
import { Formulario, Guardar } from "@/components/panel/Formulario";
import { ImagenInput } from "@/components/panel/ImagenInput";
import { guardarLibro } from "../acciones";
import { ritmoDeLectura } from "@/lib/ritmo";
import type { Libro, Tienda } from "@/lib/tipos";

export function LibroForm({ mes, libro, actividades }: { mes: string; libro: Libro | null; actividades: { id: string; texto: string }[] }) {
  const [paginas, setPaginas] = useState(libro?.paginas ?? 300);
  const [tiendas, setTiendas] = useState<Tienda[]>(libro?.donde_comprar?.length ? libro.donde_comprar : [{ nombre: "", nota: "", url: "" }]);
  const tramos = ritmoDeLectura(`${mes}-01`, paginas || 1, "0000-00-00");
  const cambiar = (i: number, k: keyof Tienda, v: string) => setTiendas((t) => t.map((x, j) => (j === i ? { ...x, [k]: v } : x)));

  return (
    <Formulario accion={guardarLibro}>
      <input type="hidden" name="mes" value={mes} />
      <input type="hidden" name="tiendas" value={JSON.stringify(tiendas)} />
      <div className="dos">
        <div className="card">
          <div className="form">
            <div className="f full"><label htmlFor="titulo">Título</label><input id="titulo" name="titulo" defaultValue={libro?.titulo} required /></div>
            <div className="f"><label htmlFor="autora">Autora / autor</label><input id="autora" name="autora" defaultValue={libro?.autora} required /></div>
            <div className="f"><label htmlFor="paginas">Páginas <Info texto="Con las páginas se calcula solo el ritmo de lectura: se reparten entre los domingos del mes." /></label>
              <input id="paginas" name="paginas" type="number" min={1} value={paginas || ""} onChange={(e) => setPaginas(Number(e.target.value))} required /></div>
            <div className="f full"><label htmlFor="sinopsis">Sinopsis</label><textarea id="sinopsis" name="sinopsis" rows={4} defaultValue={libro?.sinopsis ?? ""} /></div>
            <div className="f full"><label htmlFor="etiquetas">Etiquetas</label><input id="etiquetas" name="etiquetas" defaultValue={libro?.etiquetas.join(", ")} placeholder="Romance, Con la autora" /><span className="ayuda">Separadas por comas</span></div>
            <div className="f full">
              <label>Dónde comprarlo en Granada</label>
              {tiendas.map((t, i) => (
                <div className="tienda-fila" key={i}>
                  <input aria-label="Nombre de la librería" placeholder="Librería" value={t.nombre} onChange={(e) => cambiar(i, "nombre", e.target.value)} />
                  <input aria-label="Nota" placeholder="Nota (p. ej. 10 % diciendo BESO)" value={t.nota ?? ""} onChange={(e) => cambiar(i, "nota", e.target.value)} />
                  <input aria-label="Enlace" placeholder="Enlace (opcional)" value={t.url ?? ""} onChange={(e) => cambiar(i, "url", e.target.value)} />
                  <button type="button" className="btn ghost sm" aria-label="Quitar librería" onClick={() => setTiendas((x) => x.filter((_, j) => j !== i))}>✕</button>
                </div>
              ))}
              <button type="button" className="btn ghost sm" onClick={() => setTiendas((x) => [...x, { nombre: "", nota: "", url: "" }])}>+ Añadir librería</button>
            </div>
          </div>
        </div>
        <div style={{ display: "grid", gap: 18 }}>
          <div className="card"><h3>Portada</h3><ImagenInput nombre="portada" actual={libro?.portada_url ?? null} texto="Elige la portada" /></div>
          <div className="card">
            <h3>Ritmo de lectura <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}>· automático</span></h3>
            <div className="muted" style={{ fontSize: 13.5 }}>Un tramo por cada domingo del mes, que es cuando comentáis el libro.</div>
            <div className="tramos" style={{ ["--n" as string]: tramos.length }}>
              {tramos.map((t) => <div className="tramo" key={t.domingo}><b>Dom {Number(t.domingo.slice(8))}</b>{t.hasta < t.desde ? "repaso" : `${t.desde}–${t.hasta}`}</div>)}
            </div>
          </div>
          <div className="card">
            <h3>Dónde se comenta los domingos</h3>
            <div className="f"><label htmlFor="enlace">Enlace al grupo o canal</label><input id="enlace" name="enlace_comentarios" type="url" defaultValue={libro?.enlace_comentarios ?? ""} placeholder="https://chat.whatsapp.com/…" /></div>
          </div>
          <div className="card">
            <h3>Comentar el final en persona <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}>· opcional</span></h3>
            <div className="f"><label htmlFor="final">Actividad enlazada</label>
              <select id="final" name="actividad_final_id" defaultValue={libro?.actividad_final_id ?? ""}>
                <option value="">Ninguna este mes</option>
                {actividades.map((a) => <option key={a.id} value={a.id}>{a.texto}</option>)}
              </select>
              <span className="ayuda">Si eliges una, sale debajo del libro con su botón para apuntarse</span></div>
          </div>
          <Guardar>{libro ? "Guardar cambios" : "Publicar libro del mes"}</Guardar>
        </div>
      </div>
    </Formulario>
  );
}

import { Formulario, Guardar } from "@/components/panel/Formulario";
import { ImagenInput } from "@/components/panel/ImagenInput";
import { localDesdeIso } from "@/lib/fechas";
import type { Actividad } from "@/lib/tipos";
import { guardarActividad } from "../acciones";

export function ActividadForm({ a }: { a?: Actividad }) {
  const ini = a && !a.fecha_por_concretar ? localDesdeIso(a.inicio) : null;
  const fin = a?.fin && !a.fecha_por_concretar ? localDesdeIso(a.fin) : null;
  return (
    <Formulario accion={guardarActividad} className="card">
      <div className="form">
        {a && <input type="hidden" name="id" value={a.id} />}
        <div className="f full"><label htmlFor="titulo">Título</label><input id="titulo" name="titulo" required defaultValue={a?.titulo} placeholder="Quedada del libro de enero" /></div>
        <div className="f"><label htmlFor="tipo">Tipo</label>
          <select id="tipo" name="tipo" defaultValue={a?.tipo ?? "lectura"}>
            <option value="lectura">Club de lectura</option><option value="especial">Especial</option><option value="taller">Taller</option>
          </select></div>
        <div className="f"><label htmlFor="etiqueta">Etiqueta (opcional)</label><input id="etiqueta" name="etiqueta" defaultValue={a?.etiqueta ?? ""} placeholder="Besoquedada navideña" /><span className="ayuda">El texto pequeño encima del título</span></div>
        <div className="f"><label htmlFor="fecha">Fecha</label><input id="fecha" name="fecha" type="date" defaultValue={ini?.fecha} />
          <label className="check" style={{ marginTop: 6 }}><input type="checkbox" name="fecha_por_concretar" defaultChecked={a?.fecha_por_concretar ?? false} /> Fecha por concretar</label></div>
        <div className="f"><label>Hora</label>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <input aria-label="Hora de inicio" name="hora_inicio" type="time" defaultValue={ini?.hora ?? "18:00"} style={{ flex: 1 }} /> –
            <input aria-label="Hora de fin" name="hora_fin" type="time" defaultValue={fin?.hora ?? "20:00"} style={{ flex: 1 }} />
          </div></div>
        <div className="f"><label htmlFor="aforo">Aforo</label><input id="aforo" name="aforo" type="number" min={1} required defaultValue={a?.aforo ?? 25} /></div>
        <div className="f"><label htmlFor="precio">Precio (€)</label><input id="precio" name="precio" type="number" min={0} step="0.5" defaultValue={a && a.precio > 0 ? a.precio : ""} placeholder="Gratis" />
          <span className="ayuda">Vacío = gratis. Se paga en la actividad, en efectivo o Bizum.</span>
          <label className="check" style={{ marginTop: 6 }}><input type="checkbox" name="precio_voluntad" defaultChecked={a?.precio_voluntad ?? false} /> La voluntad (sin precio fijo, p. ej. propina)</label></div>
        <div className="f full"><label htmlFor="lugar">Lugar</label><input id="lugar" name="lugar" required defaultValue={a?.lugar} placeholder="Librería · Calle, número" /><span className="ayuda">Se enlaza solo a Google Maps</span></div>
        <div className="f full"><label htmlFor="lugar_url">Enlace del mapa (opcional)</label><input id="lugar_url" name="lugar_url" type="url" defaultValue={a?.lugar_url ?? ""} placeholder="Solo si Maps no lo encuentra bien" /></div>
        <div className="f full"><label htmlFor="descripcion">Descripción (opcional)</label><textarea id="descripcion" name="descripcion" rows={8} maxLength={6000} defaultValue={a?.descripcion ?? ""} placeholder="Cuenta en qué consiste: el plan, quién la guía, qué hay que llevar…" /><span className="ayuda">En la web sale plegada bajo «Más información». Los saltos de línea se respetan.</span></div>
        <div className="f"><label htmlFor="enlace_texto">Botón con enlace (opcional)</label><input id="enlace_texto" name="enlace_texto" maxLength={60} defaultValue={a?.enlace_texto ?? ""} placeholder="Reservar el libro" /></div>
        <div className="f"><label htmlFor="enlace_url">Enlace del botón</label><input id="enlace_url" name="enlace_url" type="url" defaultValue={a?.enlace_url ?? ""} placeholder="https://…" /></div>
        <div className="f full"><label htmlFor="nota">Nota para las asistentes</label><input id="nota" name="nota" defaultValue={a?.nota ?? ""} placeholder="Trae el libro (o tus notas)" /></div>
        <div className="f full"><label>Imagen (opcional)</label><ImagenInput nombre="imagen" actual={a?.imagen_url ?? null} texto="Puedes usar el mismo cartel de Instagram" /></div>
        <label className="full check"><input type="checkbox" name="lista_espera" defaultChecked={a?.lista_espera ?? true} /> Abrir lista de espera cuando se llene</label>
        <label className="full check"><input type="checkbox" name="recordatorio" defaultChecked={a?.recordatorio ?? true} /> Mandar un recordatorio el día antes</label>
        <label className="full check"><input type="checkbox" name="publicada" defaultChecked={a?.publicada ?? true} /> Visible en la web <span className="muted">(desmárcalo para prepararla sin que se vea)</span></label>
        <div className="pie full"><Guardar>{a ? "Guardar cambios" : "Publicar actividad"}</Guardar></div>
      </div>
    </Formulario>
  );
}

import { Inscribirse } from "./InscribirseBoton";
import { Tiendas } from "./Tiendas";
import { diaNum, mesCorto, fechaCorta, hora } from "@/lib/fechas";
import { ritmoDeLectura } from "@/lib/ritmo";
import type { ActividadPublica, Libro } from "@/lib/tipos";
import { IconoMensaje } from "@/components/Logo";

function hoyGranada() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
}

export function LibroDelMes({ libro, final }: { libro: Libro; final: ActividadPublica | null }) {
  const tramos = ritmoDeLectura(libro.mes, libro.paginas, hoyGranada());
  const porSemana = Math.round(libro.paginas / Math.max(1, tramos.length));
  return (
    <div className="libro-card">
      <div>
        {libro.portada_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="portada-img" src={libro.portada_url} alt={`Portada de ${libro.titulo}`} />
        ) : (
          <div className="portada" aria-hidden="true">
            <div className="copos">✻ ✻ ✻</div>
            <div className="t">{libro.titulo}</div>
            <div className="a">{libro.autora}</div>
          </div>
        )}
      </div>
      <div className="libro-info">
        <h3 className="groovy" style={{ color: "var(--tinta)" }}>{libro.titulo}</h3>
        <div className="autora script" style={{ fontSize: 30 }}>{libro.autora}</div>
        <div className="chips">
          {libro.etiquetas.map((e) => <span className="chip" key={e}>{e}</span>)}
          <span className="chip">{libro.paginas} páginas</span>
        </div>
        {libro.sinopsis && <p>{libro.sinopsis}</p>}

        {tramos.length > 0 && (
          <div className="ritmo" style={{ ["--n" as string]: tramos.length }}>
            <div className="ritmo-head"><b>Ritmo de lectura</b><small>{tramos.length} domingos · ~{porSemana} págs. por semana</small></div>
            <div className="tramos">
              {tramos.map((t) => (
                <div key={t.domingo} className={`tramo ${t.estado === "hecho" ? "hecho" : t.estado === "ahora" ? "ahora" : ""} ${t.hasta < t.desde ? "vacio" : ""}`}>
                  <span className="dom">Dom {diaNum(t.domingo + "T12:00:00Z")} {mesCorto(t.domingo + "T12:00:00Z")}</span>
                  {t.hasta < t.desde ? "repaso" : `págs. ${t.desde}–${t.hasta}`}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="online">
          <span className="online-ico"><IconoMensaje /></span>
          <div><b>Lo comentamos cada domingo, online</b>
            <span className="muted">En los grupos del club. ¿Aún no estás? Únete y te añadimos.</span></div>
          {libro.enlace_comentarios
            ? <a className="btn ghost sm" href={libro.enlace_comentarios} target="_blank" rel="noopener noreferrer">Ir al grupo</a>
            : <a className="btn ghost sm" href="#unete">Unirme</a>}
        </div>

        {final && new Date(final.inicio) > new Date() && (
          <div className="final-enlazada">
            <span className="tipo">Opcional · este mes sí</span>
            <div><b>Comentamos el final en persona</b> · {final.fecha_por_concretar ? "fecha por concretar" : `${fechaCorta(final.inicio)}, ${hora(final.inicio)}`} · {final.lugar}</div>
            <Inscribirse actividad={final} texto="Apúntate" />
          </div>
        )}
        <Tiendas tiendas={libro.donde_comprar} />
      </div>
    </div>
  );
}

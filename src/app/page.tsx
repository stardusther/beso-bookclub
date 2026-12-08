import Link from "next/link";
import { connection } from "next/server";
import { Actividades } from "@/components/Actividades";
import { LibroDelMes } from "@/components/LibroDelMes";
import { LogoLabios } from "@/components/Logo";
import { Unete } from "@/components/Unete";
import { Votacion } from "@/components/Votacion";
import { datosPortada } from "@/lib/datos";
import { mesAnio } from "@/lib/fechas";

export default async function Portada() {
  await connection(); // siempre datos frescos: las plazas cambian a cada momento
  const { mes, libro, actividades, leidos, magazine, votacion, resultados, votacionCerrada, fotos } = await datosPortada();
  const final = libro?.actividad_final_id ? actividades.find((a) => a.id === libro.actividad_final_id) ?? null : null;
  const nombreMes = mesAnio(mes + "T12:00:00Z").split(" ")[0].toLowerCase();

  return (
    <>
      <header>
        <div className="wrap nav">
          <a href="#" className="logo" aria-label="BESO bookclub, inicio">
            <LogoLabios />
            <span className="cond" style={{ fontSize: 13 }}>bookclub</span>
          </a>
          <ul>
            <li><a href="#libro">Libro del mes</a></li>
            {votacion && !votacion.ganadora_id && <li><a href="#votacion">Vota el libro</a></li>}
            <li><a href="#actividades">Actividades</a></li>
            <li><a href="#como">Cómo funciona</a></li>
            {leidos.length > 0 && <li><a href="#leidos">Ya leídos</a></li>}
          </ul>
          <a className="btn" href="#unete">Únete al club</a>
        </div>
      </header>

      <main>
        <div className="hero">
          <span className="flor flor-1" aria-hidden="true">✻</span>
          <span className="flor flor-2" aria-hidden="true">✻</span>
          <div className="wrap">
            <div>
              <span className="kicker cond">Apúntate a</span>
              <h1 className="groovy">BESO</h1>
              <p className="sub">Tu nuevo club de lectura en Granada</p>
              <div className="ctas">
                <a className="btn" href="#actividades">Ver próximas quedadas</a>
                {libro && <a className="btn ghost" href="#libro">Libro de {nombreMes}</a>}
              </div>
            </div>
            <div className="collage" aria-hidden="true">
              {([1, 2] as const).map((n) => {
                const foto = fotos[n];
                return (
                  <div className={`polaroid p${n}`} key={n}>
                    {foto?.url
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img className="ph foto" src={foto.url} alt="" />
                      : <div className="ph" />}
                  </div>
                );
              })}
              <div className="polaroid p3"><div className="clip" />
                {libro?.portada_url
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img className="ph" src={libro.portada_url} alt="" style={{ objectFit: "cover", width: "100%" }} />
                  : <div className="ph" />}
                <span>¡nunca es tarde!</span>
              </div>
            </div>
          </div>
        </div>

        {libro && (
          <section className="libro" id="libro">
            <div className="wrap">
              <div className="sec-head">
                <div><span className="eyebrow cond">{mesAnio(mes + "T12:00:00Z")}</span><h2 className="groovy">Libro del mes</h2></div>
                <p>Lo leemos durante el mes y lo comentamos cada domingo.</p>
              </div>
              <LibroDelMes libro={libro} final={final} />
            </div>
          </section>
        )}

        {votacion && (
          <Votacion votacion={votacion} resultados={resultados} cerrada={votacionCerrada}
            nombreMes={mesAnio(votacion.mes + "T12:00:00Z").split(" ")[0].toLowerCase()} />
        )}

        <section id="actividades">
          <div className="wrap">
            <div className="sec-head">
              <div><span className="eyebrow cond">Agenda</span><h2 className="groovy">Próximas actividades</h2></div>
              <p>Las plazas son limitadas. Apúntate en 30 segundos, sin crear cuenta.</p>
            </div>
            <Actividades actividades={actividades} />
          </div>
        </section>

        <section className="como" id="como">
          <div className="wrap">
            <div className="sec-head">
              <div><h2 className="groovy">¿Cómo funciona?</h2></div>
              <p className="script" style={{ fontSize: 30, lineHeight: 1.1 }}>Nunca es demasiado tarde para apuntarte a <span className="groovy" style={{ fontSize: 24, letterSpacing: 1 }}>BESO</span></p>
            </div>
            <div className="pasos">
              <div className="paso"><h5>Elige una actividad</h5><p>Mira la fecha, la hora, el sitio y cuántas plazas quedan.</p></div>
              <div className="paso"><h5>Apúntate</h5><p>Solo tu nombre y tu email. Te llega la confirmación al momento.</p></div>
              <div className="paso"><h5>Ven a la quedada</h5><p>Te recordamos el día antes. Si no puedes venir, libera tu plaza desde el email.</p></div>
            </div>
          </div>
        </section>

        {leidos.length > 0 && (
          <section id="leidos" style={{ paddingTop: 80 }}>
            <div className="wrap">
              <div className="sec-head">
                <div><span className="eyebrow cond">Nuestra estantería</span><h2 className="groovy">Ya hemos leído</h2></div>
              </div>
              <div className="estante">
                {leidos.map((l, i) => (
                  <div className="lomo" key={l.id}>
                    {l.portada_url
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={l.portada_url} alt={`Portada de ${l.titulo}`} />
                      : <div className="cv" style={{ background: COLORES[i % COLORES.length] }}>{l.titulo}</div>}
                    <small>{mesAnio(l.mes + "T12:00:00Z")}</small>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {magazine && (
          <section style={{ paddingTop: 20 }}>
            <div className="wrap">
              <div className="mag">
                <div>
                  <h3>BESO<br />Magazine</h3>
                  <div className="num">número #{magazine.numero} · {magazine.titulo}</div>
                  <p>Reseñas, horóscopo lector y entrevistas.</p>
                  <div className="ctas" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <Link className="btn" href={`/revista/${magazine.numero}`}>Leer la revista</Link>
                    <Link className="btn ghost" href="/revista">Todos los números</Link>
                  </div>
                </div>
                {magazine.portada_url
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img className="mag-cover" src={magazine.portada_url} alt={`Portada de BESO Magazine #${magazine.numero}`} style={{ objectFit: "cover", padding: 0 }} />
                  : <div className="mag-cover"><div className="groovy">BESO<br /><span className="script" style={{ fontSize: 30, color: "var(--tinta)" }}>magazine</span></div><div className="cond" style={{ fontSize: 11 }}>besobookclub · #{magazine.numero}</div></div>}
              </div>
            </div>
          </section>
        )}

        <section id="unete" style={{ paddingTop: 20, paddingBottom: 0 }}>
          <div className="wrap"><Unete /></div>
        </section>
      </main>

      <footer>
        <div className="wrap">
          <div>
            <div className="groovy" style={{ fontSize: 36, color: "var(--rosa)" }}>BESO bookclub</div>
            <div>Club de lectura en Granada</div>
          </div>
          <div className="pie-enlaces">
            <a href="https://www.instagram.com/besobookclub/" target="_blank" rel="noopener noreferrer">Instagram @besobookclub</a>
            <a href="#unete">Únete al club</a>
            <a href="/privacidad" className="pie-sec" style={{ marginTop: 8 }}>Privacidad</a>
            <a href="/panel" className="pie-sec">Acceso organizadoras</a>
          </div>
        </div>
      </footer>
    </>
  );
}

const COLORES = ["#7a3b5a", "#c0603f", "#3f5f7a", "#8a7a3a", "#b04a55", "#4d6b4f"];

import { organizadora } from "@/lib/panel";
import { fechaCorta, fechaLarga, hora, mesActual, mesAnio } from "@/lib/fechas";
import { Formulario, Guardar } from "@/components/panel/Formulario";
import { AvisoReparto, EstadoEnvio, preguntaEnvio } from "@/components/panel/EstadoEnvio";
import { enviadosHoy, estadoEnvio } from "@/lib/cola";
import { enviarAgenda } from "../acciones";

// Al enviar, los emails que caben hoy salen en el momento: puede tardar un poco.
export const maxDuration = 300;

export default async function Agenda() {
  const { sb, email } = await organizadora();
  const [{ count: destinatarias }, { count: total }, { data: libro }, { data: acts }, { data: enviada }] = await Promise.all([
    sb.from("miembros").select("*", { count: "exact", head: true }).eq("quiere_agenda", true),
    sb.from("miembros").select("*", { count: "exact", head: true }),
    sb.from("libros").select("titulo, autora").eq("mes", mesActual()).maybeSingle(),
    sb.from("actividades").select("id, titulo, inicio, precio, precio_voluntad, fecha_por_concretar").eq("publicada", true).gte("inicio", new Date().toISOString()).order("inicio").limit(10),
    sb.from("agendas_enviadas").select("enviada_at, enviada_por, destinatarias, envio_id").eq("mes", mesActual()).maybeSingle(),
  ]);
  const [hoy, estado] = await Promise.all([enviadosHoy(), enviada?.envio_id ? estadoEnvio(enviada.envio_id) : null]);
  const n = destinatarias ?? 0;
  const mes = mesAnio(mesActual() + "T12:00:00Z").split(" ")[0].toLowerCase();

  return (
    <>
      <div className="titulo"><h2 className="groovy">Agenda por email</h2></div>
      <div className="dos">
        <div className="card">
          <h3>Vista previa <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}>· se monta sola con el libro y las actividades</span></h3>
          <Formulario accion={enviarAgenda}>
            <div className="email-prev">
              <div className="cab groovy">BESO · {mes}</div>
              <div className="cuerpo">
                <div className="f"><label htmlFor="mensaje">Un mensaje vuestro (opcional)</label>
                  <textarea id="mensaje" name="mensaje" rows={3} placeholder="¡Hola! Este mes empezamos con…" /></div>
                <p><b>📖 Libro del mes:</b> {libro ? `«${libro.titulo}», de ${libro.autora}` : <span className="muted">aún no está puesto</span>}</p>
                <p><b>📅 Próximas actividades</b></p>
                <ul style={{ paddingLeft: 18, margin: 0 }}>
                  {acts?.length ? acts.map((a) => <li key={a.id}>{a.fecha_por_concretar ? "Fecha por concretar" : fechaLarga(a.inicio)} · {a.titulo}{a.precio_voluntad ? " · la voluntad" : Number(a.precio) > 0 ? ` · ${Number(a.precio)} €` : ""}</li>)
                    : <li className="muted">No hay actividades próximas</li>}
                </ul>
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
              <Guardar name="modo" value="prueba" className="btn ghost" pendiente="Enviando…">Enviarme una prueba</Guardar>
              {!enviada && (
                <Guardar name="modo" value="todas" pendiente="Enviando…" confirmar={preguntaEnvio("la agenda", n, hoy, " Solo se puede mandar una vez al mes.")}>
                  Enviar a {n} miembros
                </Guardar>
              )}
            </div>
            {!enviada && <AvisoReparto total={n} enviadosHoy={hoy} />}
            {enviada && (
              <p className="aviso-enviada">
                La agenda de {mes} ya se envió el {fechaCorta(enviada.enviada_at)} a las {hora(enviada.enviada_at)} ({enviada.enviada_por}).{" "}
                {estado ? <EstadoEnvio e={estado} /> : enviada.destinatarias != null && <>Llegó a {enviada.destinatarias} miembros.</>}{" "}
                Solo se manda una vez al mes: la del mes que viene se podrá enviar a partir del día 1.
              </p>
            )}
            <p className="muted" style={{ fontSize: 13 }}>La prueba te llega a {email}. Mira que se ve bien antes de enviarla a todo el club.</p>
          </Formulario>
        </div>
        <div className="card">
          <h3>Destinatarias</h3>
          <b className="groovy" style={{ fontSize: 40, color: "var(--rojo)" }}>{destinatarias ?? 0}</b>
          <p className="muted" style={{ margin: "0 0 12px" }}>miembros que marcaron «quiero la agenda» (de {total ?? 0})</p>
          <p className="muted" style={{ fontSize: 13 }}>Cada email lleva un enlace para darse de baja (obligatorio por la protección de datos, RGPD).</p>
        </div>
      </div>
    </>
  );
}

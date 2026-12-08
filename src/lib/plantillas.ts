import { cuando, fechaLarga } from "./fechas";
import { url } from "./email";

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Marco común de todos los emails (estilos en línea: los clientes de correo no leen CSS externo). */
export function marco(titulo: string, cuerpo: string, pie = "") {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#FBF4EA;font-family:Helvetica,Arial,sans-serif;color:#3B1D1B">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" style="max-width:520px;background:#fff;border-radius:16px;overflow:hidden">
<tr><td style="background:#EBAAAC;line-height:0"><img src="${url("/email/cabecera.png")}" width="520" alt="BESO bookclub · Club de lectura · Granada" style="display:block;width:100%;max-width:520px;height:auto;border:0;color:#D23A2C;font-size:24px;font-weight:bold;line-height:1.4"></td></tr>
<tr><td style="padding:24px;font-size:15px;line-height:1.55"><h1 style="margin:0 0 12px;font-size:22px;color:#D23A2C">${titulo}</h1>${cuerpo}</td></tr>
<tr><td style="padding:14px 24px 22px;font-size:12px;color:#7a4a46;border-top:1px solid #f1e3de">${pie}BESO bookclub · Club de lectura en Granada · <a href="https://www.instagram.com/besobookclub/" style="color:#7a4a46">@besobookclub</a></td></tr>
</table></td></tr></table>
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#FBF4EA">Ref. ${crypto.randomUUID()}</div></body></html>`;
}

const boton = (texto: string, href: string, secundario = false) =>
  `<a href="${href}" style="display:inline-block;margin:6px 6px 0 0;padding:11px 18px;border-radius:999px;text-decoration:none;font-weight:bold;font-size:14px;${
    secundario ? "color:#D23A2C;border:2px solid #D23A2C" : "background:#D23A2C;color:#fff"
  }">${texto}</a>`;

export type ActividadEmail = { id: string; titulo: string; inicio: string; fin: string | null; lugar: string; precio: number; precio_voluntad?: boolean; nota: string | null; fecha_por_concretar?: boolean };

const ficha = (a: ActividadEmail) => `<div style="background:#FBF4EA;border-radius:12px;padding:14px 16px;margin:14px 0;font-size:15px;line-height:1.5">
<b>${esc(a.titulo)}</b><br>${cuando(a)}${a.fecha_por_concretar ? " (te avisamos en cuanto la haya)" : ""}<br>${esc(a.lugar)}
${a.precio_voluntad ? "<br>Precio: <b>la voluntad</b> · lleva algo de efectivo" : a.precio > 0 ? `<br>Precio: <b>${a.precio} €</b> · se paga allí, en efectivo o Bizum` : ""}${a.nota ? `<br><i>${esc(a.nota)}</i>` : ""}</div>`;

const calendario = (a: ActividadEmail) =>
  a.fecha_por_concretar ? "" : boton("📅 Añadir a mi calendario", url(`/api/calendario/${a.id}`));

const cancelar = (token: string) =>
  `<p style="font-size:13px;color:#7a4a46;margin-top:18px">¿No puedes venir? <a href="${url(`/cancelar/${token}`)}" style="color:#D23A2C">Libera tu plaza</a> para que otra persona pueda ir.</p>`;

export function emailConfirmada(nombre: string, a: ActividadEmail, token: string) {
  return {
    asunto: `💋 Plaza reservada: ${a.titulo}`,
    html: marco(`¡Nos vemos allí, ${esc(nombre)}!`,
      `<p>Tu plaza está reservada.</p>${ficha(a)}${calendario(a)}${cancelar(token)}`),
  };
}

export function emailEspera(nombre: string, a: ActividadEmail, token: string) {
  return {
    asunto: `Estás en la lista de espera: ${a.titulo}`,
    html: marco(`Estás en la lista, ${esc(nombre)}`,
      `<p>Ahora mismo está completo. Si alguien libera su plaza, te la damos por orden de llegada y te avisamos por email.</p>${ficha(a)}${cancelar(token)}`),
  };
}

export function emailPromovida(nombre: string, a: ActividadEmail, token: string) {
  return {
    asunto: `🎉 ¡Se ha liberado una plaza para ti! ${a.titulo}`,
    html: marco(`¡Tienes plaza, ${esc(nombre)}!`,
      `<p>Se ha liberado una plaza y era tuya: ya tienes tu plaza confirmada.</p>${ficha(a)}${calendario(a)}${cancelar(token)}`),
  };
}

export function emailRecordatorio(nombre: string, a: ActividadEmail, token: string) {
  return {
    asunto: `Mañana: ${a.titulo}`,
    html: marco(`¡Mañana nos vemos, ${esc(nombre)}!`, `<p>Te recordamos tu plaza:</p>${ficha(a)}${cancelar(token)}`),
  };
}

export function emailMensaje(nombre: string, asunto: string, mensaje: string, a: ActividadEmail) {
  const cuerpo = esc(mensaje).replace(/\n/g, "<br>");
  return { asunto, html: marco(`Hola, ${esc(nombre)}`, `<p style="line-height:1.6">${cuerpo}</p>${ficha(a)}`) };
}

export function emailBienvenida(nombre: string) {
  return {
    asunto: "💋 ¡Ya eres de BESO!",
    html: marco(`¡Ya eres de BESO, ${esc(nombre)}!`,
      `<p>Te escribiremos por Instagram para añadirte a los grupos donde comentamos el libro cada domingo.</p>${boton("Ver el libro del mes", url("/#libro"))}`),
  };
}

/** Para quien rellena «Únete» con un correo que ya era miembro. */
export function emailYaEresDeBeso(nombre: string) {
  return {
    asunto: "💋 Ya formabas parte de BESO",
    html: marco(`¡Hola, ${esc(nombre)}!`,
      `<p>Alguien (seguramente tú) ha vuelto a rellenar «Únete a BESO» con este email, pero ya formabas parte del club, así que no hemos cambiado nada.</p>
<p>Si quieres cambiar tus datos o volver a recibir la agenda, contesta a este email y lo hacemos nosotras.</p>${boton("Ver el libro del mes", url("/#libro"))}`),
  };
}

export type AgendaDatos = {
  mesTexto: string;
  mensaje: string;
  libro: { titulo: string; autora: string } | null;
  actividades: ActividadEmail[];
};

export function emailAgenda(nombre: string, d: AgendaDatos, tokenBaja: string) {
  const acts = d.actividades.length
    ? d.actividades.map((a) => `<li style="margin-bottom:8px">${a.fecha_por_concretar ? "Fecha por concretar" : fechaLarga(a.inicio)} · <b>${esc(a.titulo)}</b>${a.precio_voluntad ? " · la voluntad" : a.precio > 0 ? ` · ${a.precio} €` : ""} · <a href="${url("/#actividades")}" style="color:#D23A2C">Apúntate</a></li>`).join("")
    : "<li>Pronto anunciaremos nuevas actividades.</li>";
  return {
    asunto: `💋 La agenda BESO de ${d.mesTexto}`,
    html: marco(`La agenda de ${d.mesTexto}`,
      `${d.mensaje ? `<p style="line-height:1.6">${esc(d.mensaje).replace(/\n/g, "<br>")}</p>` : ""}
${d.libro ? `<p>📖 <b>Libro del mes:</b> «${esc(d.libro.titulo)}», de ${esc(d.libro.autora)}</p>` : ""}
<p>📅 <b>Próximas actividades</b></p><ul style="padding-left:18px;line-height:1.5">${acts}</ul>${boton("Ver la web", url("/"))}`,
      `Recibes este email porque te uniste a BESO y pediste la agenda. <a href="${url(`/baja/${tokenBaja}`)}" style="color:#7a4a46">Darme de baja</a><br>`),
  };
}

export function emailMagazine(nombre: string, m: { numero: number; titulo: string; portada_url: string | null }, tokenBaja: string) {
  const leer = url(`/revista/${m.numero}`);
  return {
    asunto: `💋 Ya está aquí BESO Magazine #${m.numero}`,
    html: marco(`¡Nuevo número de BESO Magazine!`,
      `<p>Hola, ${esc(nombre)}:</p>
<p>Ya puedes leer el número ${m.numero}: <b>${esc(m.titulo)}</b>. Reseñas, horóscopo lector, entrevistas y todo lo que pasa en el club.</p>
${m.portada_url ? `<p style="text-align:center;margin:18px 0"><a href="${leer}"><img src="${esc(m.portada_url)}" width="240" alt="Portada de BESO Magazine #${m.numero}" style="display:inline-block;width:240px;max-width:100%;height:auto;border:0;border-radius:4px"></a></p>` : ""}
${boton("Leer la revista", leer)}`,
      `Recibes este email porque te uniste a BESO y pediste los emails del club. <a href="${url(`/baja/${tokenBaja}`)}" style="color:#7a4a46">Darme de baja</a><br>`),
  };
}

/** Para las organizadoras: la votación del libro se ha cerrado sola. */
export function emailVotacionCerrada(c: { mes: string; ganadora: string | null; votos: number; empatadas: string[] | null }) {
  const mes = new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${c.mes}T12:00:00Z`));
  const panel = boton("Abrir la votación en el panel", url("/panel/votacion"));
  if (c.ganadora) {
    return {
      asunto: `Votación cerrada: «${c.ganadora}» es el libro de ${mes}`,
      html: marco("La votación se ha cerrado",
        `<p>Se acabó el plazo y ha ganado <b>«${esc(c.ganadora)}»</b> con ${c.votos} ${c.votos === 1 ? "voto" : "votos"}.</p>
<p>Ya sale en la web como ganadora y como libro de ${mes}. Si queréis cambiar algo (la portada, el número de páginas…), hacedlo desde «Libro del mes» en el panel.</p>
${panel}`),
    };
  }
  const motivo = c.votos === 0
    ? "nadie ha votado"
    : `hay empate a ${c.votos} ${c.votos === 1 ? "voto" : "votos"} entre ${(c.empatadas ?? []).map((t) => `«${esc(t)}»`).join(" y ")}`;
  return {
    asunto: `Votación cerrada sin ganadora: os toca elegir el libro de ${mes}`,
    html: marco("La votación se ha cerrado sin ganadora",
      `<p>Se acabó el plazo, pero ${motivo}, así que no se ha anunciado ninguna sola.</p>
<p>Desde el panel podéis anunciar la que elijáis o alargar el plazo: si lo alargáis, al llegar la nueva fecha se vuelve a cerrar sola.</p>
${panel}`),
  };
}

import Link from "next/link";
import { organizadora } from "@/lib/panel";
import { fechaCorta } from "@/lib/fechas";
import { Formulario, Guardar } from "@/components/panel/Formulario";
import { ImagenInput } from "@/components/panel/ImagenInput";
import { Info } from "@/components/panel/Info";
import { PdfRevista } from "@/components/panel/PdfRevista";
import { AvisoReparto, EstadoEnvio, preguntaEnvio } from "@/components/panel/EstadoEnvio";
import { enviadosHoy, type EstadoEnvio as Estado } from "@/lib/cola";
import type { Magazine } from "@/lib/tipos";
import { avisarMagazine, guardarMagazine } from "../acciones";

type Contador = { magazine_id: string; lecturas: number; descargas: number };


// Al enviar, los emails que caben hoy salen en el momento: puede tardar un poco.
export const maxDuration = 300;

export default async function MagazinePagina({ searchParams }: { searchParams: Promise<{ numero?: string; nuevo?: string }> }) {
  const { sb } = await organizadora();
  const { numero, nuevo } = await searchParams;
  const [{ data: todas }, { data: cuentas }, { count: destinatarias }, { data: envios }, hoy] = await Promise.all([
    sb.from("magazines").select("*").order("numero", { ascending: false }).returns<Magazine[]>(),
    sb.rpc("contador_magazines"),
    sb.from("miembros").select("*", { count: "exact", head: true }).eq("quiere_agenda", true),
    sb.from("envios_resumen").select("id, total, enviados, pendientes, fallidos").returns<(Estado & { id: string })[]>(),
    enviadosHoy(),
  ]);
  const lista = todas ?? [];
  const estadoDe = new Map((envios ?? []).map((e) => [e.id, e]));
  const n = destinatarias ?? 0;
  const contador = new Map(((cuentas ?? []) as Contador[]).map((c) => [c.magazine_id, c]));
  const m = nuevo ? undefined : lista.find((x) => x.numero === Number(numero)) ?? lista[0];
  const siguiente = (lista[0]?.numero ?? 0) + 1;

  return (
    <>
      <div className="titulo">
        <h2 className="groovy">BESO Magazine</h2>
        {!nuevo && <Link className="btn" href="/panel/magazine?nuevo=1">+ Nuevo número</Link>}
      </div>
      <p className="muted">En la web sale siempre el número más alto. Cada número se lee en <Link href="/revista" target="_blank">besobookclub.es/revista</Link>, y el botón «Descargar PDF» lleva a vuestro enlace.</p>

      <Formulario accion={guardarMagazine} className="card" key={m?.id ?? "nuevo"}>
        <h3 style={{ marginTop: 0 }}>{m ? `Número ${m.numero}` : "Nuevo número"}</h3>
        <div className="form">
          <div className="f"><label htmlFor="numero">Número</label><input id="numero" name="numero" type="number" min={1} required defaultValue={m?.numero ?? siguiente} readOnly={!!m} /></div>
          <div className="f"><label htmlFor="titulo">Título del número</label><input id="titulo" name="titulo" required defaultValue={m?.titulo} placeholder="Especial Navidad" /></div>
          <div className="f full">
            <label htmlFor="enlace">Enlace para descargar el PDF <Info texto="Drive, Canva… Es a donde lleva el botón «Descargar PDF». Así las descargas no gastan el plan gratuito de la web." /></label>
            <input id="enlace" name="enlace" type="url" required defaultValue={m?.enlace} placeholder="https://…" />
          </div>
          <div className="f full">
            <label>PDF para leerla en la web <Info texto="Cada página se convierte en una imagen que se ve en el lector de la web. El PDF no se guarda: para descargarlo se usa el enlace de arriba." /></label>
            <PdfRevista actuales={m?.paginas.length ?? 0} />
          </div>
          <div className="f full">
            <label>Portada <Info texto="Opcional: si no eliges una, la portada es la primera página del PDF." /></label>
            <ImagenInput nombre="portada" actual={m?.portada_url ?? null} texto="Elige la portada" />
          </div>
          <div className="pie full"><Guardar /></div>
        </div>
      </Formulario>

      {lista.length > 0 && (
        <div className="card" style={{ marginTop: 18 }}>
          <h3 style={{ marginTop: 0 }}>Números publicados</h3>
          <table className="tabla-fichas">
            <thead><tr><th>Número</th><th className="ocultar-movil">Páginas</th><th>Lecturas</th><th>Descargas</th><th>Aviso por email</th><th></th></tr></thead>
            <tbody>
              {lista.map((x) => {
                const c = contador.get(x.id);
                return (
                  <tr key={x.id}>
                    <td className="celda-entera"><b>#{x.numero}</b> {x.titulo}</td>
                    <td className="ocultar-movil">{x.paginas.length || "Solo enlace"}</td>
                    <td data-etiqueta="Lecturas">{c?.lecturas ?? 0}</td>
                    <td data-etiqueta="Descargas">{c?.descargas ?? 0}</td>
                    <td className="celda-acciones">
                      {x.aviso_enviado_at ? (
                        <>Enviado el {fechaCorta(x.aviso_enviado_at)}.{" "}
                          {x.aviso_envio_id && estadoDe.get(x.aviso_envio_id) && <span className="muted"><EstadoEnvio e={estadoDe.get(x.aviso_envio_id)!} /></span>}</>
                      ) : (
                        <Formulario accion={avisarMagazine} className="acciones-aviso">
                          <input type="hidden" name="numero" value={x.numero} />
                          <Guardar name="modo" value="prueba" className="btn ghost sm" pendiente="Enviando…">Prueba a mí</Guardar>
                          <Guardar name="modo" value="todos" className="btn sm" pendiente="Enviando…" confirmar={preguntaEnvio(`el aviso del número ${x.numero}`, n, hoy)}>Avisar a todas</Guardar>
                          <AvisoReparto total={n} enviadosHoy={hoy} />
                        </Formulario>
                      )}
                    </td>
                    <td className="celda-acciones"><div className="acciones-fila"><Link className="btn ghost sm" href={`/panel/magazine?numero=${x.numero}`}>Editar</Link></div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>Las lecturas cuentan cada vez que alguien abre el número en la web (una por visita); las descargas, cada vez que pulsa «Descargar PDF». No se guarda quién.</p>
        </div>
      )}
    </>
  );
}

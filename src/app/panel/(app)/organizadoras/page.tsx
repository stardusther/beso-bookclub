import { organizadora } from "@/lib/panel";
import { Formulario, Guardar } from "@/components/panel/Formulario";
import { BotonConfirmar } from "@/components/panel/Confirmar";
import { anadirOrganizadora, quitarOrganizadora } from "../acciones";

export default async function Organizadoras() {
  const { sb, email } = await organizadora();
  const { data } = await sb.from("organizadoras").select("email, nombre, created_at").order("created_at");

  return (
    <>
      <div className="titulo"><h2 className="groovy">Organizadoras</h2></div>
      <p className="muted">Quien esté aquí puede entrar al panel con su email (le llega un enlace, sin contraseña).</p>
      <div className="dos">
        <div className="card" style={{ padding: "8px 12px" }}>
          <table className="tabla-fichas">
            <thead><tr><th>Nombre</th><th>Email</th><th><span className="sr-only">Acciones</span></th></tr></thead>
            <tbody>
              {(data ?? []).map((o) => (
                <tr key={o.email}>
                  <td className="celda-entera">{o.nombre}</td>
                  <td className="muted celda-entera celda-email">{o.email}</td>
                  <td className="celda-acciones"><div className="acciones-fila">
                    {o.email.toLowerCase() === email.toLowerCase() ? <span className="pill ok">Tú</span> : (
                      <form action={quitarOrganizadora}>
                        <input type="hidden" name="email" value={o.email} />
                        <BotonConfirmar pregunta={`¿Quitar el acceso al panel a ${o.nombre}?`}>Quitar</BotonConfirmar>
                      </form>
                    )}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Formulario accion={anadirOrganizadora} className="card">
          <h3>Añadir organizadora</h3>
          <div className="form">
            <div className="f full"><label htmlFor="nombre">Nombre</label><input id="nombre" name="nombre" required /></div>
            <div className="f full"><label htmlFor="email">Email</label><input id="email" name="email" type="email" required /></div>
            <div className="pie full"><Guardar>Añadir</Guardar></div>
          </div>
        </Formulario>
      </div>
    </>
  );
}

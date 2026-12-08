import Link from "next/link";
export const metadata = { title: "Privacidad · BESO bookclub" };

export default function Privacidad() {
  return (
    <main className="legal">
      <Link href="/" className="muted">← Volver</Link>
      <h1>Política de privacidad</h1>
      <p><b>Borrador: revisadlo antes de publicar y completad los datos entre corchetes.</b></p>
      <h2>Quién trata tus datos</h2>
      <p>BESO bookclub, club de lectura de Granada [nombre de la persona o asociación responsable y NIF]. Contacto: <a href="mailto:besobookclub@gmail.com">besobookclub@gmail.com</a>.</p>
      <h2>Qué datos guardamos y para qué</h2>
      <ul>
        <li><b>Al apuntarte a una actividad:</b> nombre y email, para gestionar tu plaza, mandarte la confirmación, el recordatorio y avisos sobre esa actividad.</li>
        <li><b>Al unirte al club:</b> nombre, email e Instagram, para añadirte a los grupos del club y, si lo marcas, mandarte la agenda mensual y el aviso de cada número de BESO Magazine.</li>
      </ul>
      <p>La base legal es tu consentimiento, que puedes retirar cuando quieras.</p>
      <h2>Cuánto tiempo</h2>
      <p>Las inscripciones a actividades se borran solas 12 meses después de la actividad. Los datos de miembros del club se guardan hasta que pidas que los borremos.</p>
      <h2>Con quién se comparten</h2>
      <p>Con nadie para fines comerciales. Usamos proveedores técnicos para alojar la web y enviar emails (Supabase, Vercel y Brevo), con servidores en la Unión Europea siempre que es posible.</p>
      <h2>Tus derechos</h2>
      <p>Puedes pedir ver, corregir o borrar tus datos escribiendo a <a href="mailto:besobookclub@gmail.com">besobookclub@gmail.com</a>. Cada email de la agenda y de la revista incluye un enlace para darte de baja. También puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>
    </main>
  );
}

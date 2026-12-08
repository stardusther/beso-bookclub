"use client";
import { useState } from "react";
import { supabaseNavegador } from "@/lib/supabase/navegador";

/** Ancho de cada página en píxeles: nítida en pantallas retina sin pesar demasiado (~150-250 KB). */
const ANCHO = 1000;
const SUBIDAS_A_LA_VEZ = 4;

type Estado =
  | { fase: "nada" }
  | { fase: "trabajando"; hechas: number; total: number }
  | { fase: "lista"; urls: string[] }
  | { fase: "error"; mensaje: string };

/**
 * Elegir el PDF de la revista. En el navegador se convierte cada página en una imagen WebP
 * y se sube directamente a Supabase (el PDF entero nunca pasa por el servidor). El formulario
 * recibe solo la lista de URLs en el campo oculto `paginas`.
 */
export function PdfRevista({ actuales }: { actuales: number }) {
  const [estado, setEstado] = useState<Estado>({ fase: "nada" });
  const [quitar, setQuitar] = useState(false);

  async function elegir(e: React.ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    e.target.value = ""; // el PDF no viaja con el formulario
    if (!archivo) return;
    if (archivo.type !== "application/pdf") { setEstado({ fase: "error", mensaje: "Tiene que ser un PDF." }); return; }
    setQuitar(false);
    try {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerPort ??= new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
      const tarea = pdfjs.getDocument({ data: await archivo.arrayBuffer() });
      const doc = await tarea.promise;
      const total = doc.numPages;
      setEstado({ fase: "trabajando", hechas: 0, total });

      const sb = supabaseNavegador();
      const carpeta = `magazine/${crypto.randomUUID()}`;
      const urls: string[] = new Array(total);
      const subiendo = new Set<Promise<void>>();
      let hechas = 0;
      let fallo: Error | null = null;

      for (let n = 1; n <= total; n++) {
        const pagina = await doc.getPage(n);
        const base = pagina.getViewport({ scale: 1 });
        const viewport = pagina.getViewport({ scale: ANCHO / base.width });
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        await pagina.render({ canvas, viewport }).promise;
        const blob = await new Promise<Blob>((r, f) => canvas.toBlob((b) => (b ? r(b) : f(new Error("canvas"))), "image/webp", 0.8));
        pagina.cleanup();

        const ruta = `${carpeta}/${String(n).padStart(3, "0")}.webp`;
        const subida = sb.storage.from("imagenes").upload(ruta, blob, { contentType: "image/webp", cacheControl: "31536000" })
          .then(({ error }) => {
            if (error) { fallo ??= new Error(`No se pudo subir la página ${n}.`); return; }
            urls[n - 1] = sb.storage.from("imagenes").getPublicUrl(ruta).data.publicUrl;
            hechas++;
            setEstado({ fase: "trabajando", hechas, total });
          })
          .finally(() => subiendo.delete(subida));
        subiendo.add(subida);
        if (subiendo.size >= SUBIDAS_A_LA_VEZ) await Promise.race(subiendo);
        if (fallo) throw fallo;
      }
      await Promise.all(subiendo);
      if (fallo) throw fallo;
      setEstado({ fase: "lista", urls });
      void tarea.destroy(); // libera memoria; no hace falta esperarlo
    } catch (err) {
      console.error(err);
      setEstado({ fase: "error", mensaje: err instanceof Error && err.message.startsWith("No se pudo") ? err.message : "No se pudo leer el PDF. Prueba a exportarlo otra vez." });
    }
  }

  const trabajando = estado.fase === "trabajando";
  return (
    <div>
      <label className="subir" aria-busy={trabajando}>
        {estado.fase === "trabajando" ? (
          <>⏳ Preparando las páginas: {estado.hechas} de {estado.total}…<br /><small>No cierres esta página</small></>
        ) : estado.fase === "lista" ? (
          <>✅ {estado.urls.length} páginas listas. Pulsa «Guardar» para publicarlas.<br /><small>Pulsa aquí para elegir otro PDF</small></>
        ) : (
          <>📄 {actuales > 0 ? `Ahora hay ${actuales} páginas. Elige otro PDF para cambiarlas` : "Elige el PDF de la revista"}<br /><small>Se convierte en imágenes en tu navegador; puede tardar un minuto</small></>
        )}
        <input type="file" accept="application/pdf" onChange={elegir} disabled={trabajando} />
      </label>
      {estado.fase === "error" && <p className="error" role="alert">{estado.mensaje}</p>}
      {estado.fase === "lista" && <input type="hidden" name="paginas" value={JSON.stringify(estado.urls)} />}
      {/* Mientras se preparan las páginas, el formulario no se puede enviar. */}
      {trabajando && <input required tabIndex={-1} aria-hidden="true" className="sr-only" name="_esperando" defaultValue="" />}
      {actuales > 0 && estado.fase !== "lista" && (
        <label className="check" style={{ marginTop: 8 }}>
          <input type="checkbox" name="paginas_quitar" checked={quitar} onChange={(e) => setQuitar(e.target.checked)} /> Quitar el lector (solo quedará el enlace)
        </label>
      )}
    </div>
  );
}

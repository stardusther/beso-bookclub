"use client";
import { useRef, useState } from "react";

/**
 * Elegir una foto (también desde el móvil). La reduce en el navegador a 1200 px
 * en JPEG para que suba rápido aunque sea una foto enorme de la cámara.
 */
export function ImagenInput({ nombre, actual, texto }: { nombre: string; actual: string | null; texto: string }) {
  const [vista, setVista] = useState<string | null>(actual);
  const [quitar, setQuitar] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function elegir(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const img = await createImageBitmap(f);
    const escala = Math.min(1, 1200 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * escala);
    c.height = Math.round(img.height * escala);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/jpeg", 0.85));
    const reducida = new File([blob], "imagen.jpg", { type: "image/jpeg" });
    const dt = new DataTransfer();
    dt.items.add(reducida);
    input.current!.files = dt.files;
    setVista(URL.createObjectURL(blob));
    setQuitar(false);
  }

  return (
    <div>
      <label className="subir">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {vista && !quitar && <img src={vista} alt="Vista previa" />}
        📷 {vista && !quitar ? "Cambiar foto" : texto}
        <br /><small>Pulsa aquí o arrastra una foto (JPG, PNG o WebP)</small>
        <input ref={input} type="file" name={nombre} accept="image/jpeg,image/png,image/webp" onChange={elegir} />
      </label>
      {vista && !quitar && actual && (
        <label className="check" style={{ marginTop: 8 }}>
          <input type="checkbox" name={`${nombre}_quitar`} onChange={(e) => setQuitar(e.target.checked)} /> Quitar la foto
        </label>
      )}
    </div>
  );
}

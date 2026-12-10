export function LogoLabios({ ancho = 64 }: { ancho?: number }) {
  return (
    <svg width={ancho} height={(ancho * 110) / 200} viewBox="0 0 200 110" aria-hidden="true">
      <path d="M4 58 C30 30 55 8 82 10 C92 11 97 20 100 24 C103 20 108 11 118 10 C145 8 170 30 196 58 C170 82 140 104 100 104 C60 104 30 82 4 58Z" fill="#D23A2C" />
      <text x="100" y="76" textAnchor="middle" fontFamily="var(--f-groovy)" fontSize="52" fill="#F7D9D8">BESO</text>
    </svg>
  );
}

/** Labios rojos sin texto, para decorar (ocupa 1em de ancho: lo marca el font-size del padre). */
export function Labios() {
  return (
    <svg width="1.1em" height="0.6em" viewBox="0 0 200 110" aria-hidden="true" style={{ display: "block" }}>
      <path d="M4 58 C30 30 55 8 82 10 C92 11 97 20 100 24 C103 20 108 11 118 10 C145 8 170 30 196 58 C170 82 140 104 100 104 C60 104 30 82 4 58Z" fill="#D23A2C" />
      <path d="M22 58 C60 66 140 66 178 58" fill="none" stroke="#8E1F16" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

/** Bocadillo de conversación en trazo fino rojo, como los demás iconos. */
export function IconoMensaje() {
  return (
    <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="var(--rojo)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.6A8 8 0 1 1 21 12z" />
    </svg>
  );
}

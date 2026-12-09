export type TipoActividad = "lectura" | "especial" | "taller";
export type EstadoInscripcion = "confirmada" | "espera" | "cancelada";

export type ActividadPublica = {
  id: string;
  titulo: string;
  tipo: TipoActividad;
  etiqueta: string | null;
  inicio: string;
  fin: string | null;
  lugar: string;
  lugar_url: string | null;
  nota: string | null;
  aforo: number;
  precio: number;
  precio_voluntad: boolean;
  lista_espera: boolean;
  imagen_url: string | null;
  ocupadas: number;
  en_espera: number;
  descripcion: string | null;
  fecha_por_concretar: boolean;
  enlace_texto: string | null;
  enlace_url: string | null;
};

export type Actividad = Omit<ActividadPublica, "ocupadas" | "en_espera"> & {
  recordatorio: boolean;
  recordatorio_enviado_at: string | null;
  publicada: boolean;
  created_at: string;
};

export type Tienda = { nombre: string; nota?: string; url?: string };

export type Libro = {
  id: string;
  mes: string;
  titulo: string;
  autora: string;
  sinopsis: string | null;
  etiquetas: string[];
  paginas: number;
  portada_url: string | null;
  donde_comprar: Tienda[];
  enlace_comentarios: string | null;
  actividad_final_id: string | null;
};

export type Magazine = {
  id: string;
  numero: number;
  titulo: string;
  enlace: string;               // de aquí se descarga el PDF (Drive, Canva…)
  portada_url: string | null;
  paginas: string[];            // imágenes de las páginas para leerla en la web (vacío: solo enlace)
  aviso_enviado_at: string | null;
  /** El envío (por la cola de emails) del aviso de este número. */
  aviso_envio_id?: string | null;
  created_at: string;
};

/** Polaroids de la cabecera de la portada: 1 = izquierda, 2 = derecha. */
export type FotoPortada = { posicion: 1 | 2; url: string | null };

export type Inscripcion = {
  id: string;
  actividad_id: string;
  nombre: string;
  email: string;
  estado: EstadoInscripcion;
  token: string;
  created_at: string;
};

export type Miembro = {
  id: string;
  nombre: string;
  email: string;
  instagram: string;
  quiere_agenda: boolean;
  anadida_grupo: boolean;
  token: string;
  created_at: string;
};

export const NOMBRE_TIPO: Record<TipoActividad, string> = {
  lectura: "Club de lectura",
  especial: "Especial",
  taller: "Taller",
};

export const mapsUrl = (a: { lugar: string; lugar_url: string | null }) =>
  a.lugar_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a.lugar + ", Granada")}`;

export type Candidata = {
  id: string;
  votacion_id: string;
  titulo: string;
  autora: string;
  paginas: number;
  portada_url: string | null;
  orden: number;
};

export type Votacion = {
  id: string;
  mes: string;
  cierra_at: string;
  ganadora_id: string | null;
  /** Cuándo se revisó sola al acabar el plazo (null si aún no). */
  cierre_revisado_at: string | null;
  candidatas: Candidata[];
};

/** Votos por candidata (id → número). */
export type Recuento = Record<string, number>;

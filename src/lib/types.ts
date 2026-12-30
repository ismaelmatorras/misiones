export type TipoMision = "tarea" | "ubicacion";
export type EstadoMision = "pendiente" | "aceptada" | "rechazada" | "cumplida" | "fallida";

export interface Perfil {
  id: string;
  nombre: string;
  es_admin?: boolean;
}

export interface Mision {
  id: string;
  titulo: string;
  descripcion: string | null;
  tipo: TipoMision;
  de_usuario: string;
  para_usuario: string;
  estado: EstadoMision;
  lat: number | null;
  lng: number | null;
  direccion: string | null;
  hora_desde: string | null; // "HH:MM:SS"
  hora_hasta: string | null;
  vence_at: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface NuevaMision {
  titulo: string;
  descripcion: string | null;
  tipo: TipoMision;
  para_usuario: string;
  estado: EstadoMision;
  lat: number | null;
  lng: number | null;
  direccion: string | null;
  hora_desde: string | null;
  hora_hasta: string | null;
  vence_at: string | null;
}

export interface Recuerdo {
  id: string;
  autor: string;
  titulo: string;
  texto: string | null;
  emoji: string;
  puntaje: number | null;
  fecha: string; // "AAAA-MM-DD"
  lat: number;
  lng: number;
  lugar: string | null;
  fotos: string[]; // rutas dentro del bucket "recuerdos"
  created_at: string;
}

export type Moneda = "USD" | "DOP" | "ARS";
export type Reparto = "mitad" | "pagador" | "otro";

export interface Gasto {
  id: string;
  autor: string;
  pagador: string;
  descripcion: string;
  categoria: string;
  monto: number;
  moneda: Moneda;
  cotizacion: number;
  monto_usd: number;
  reparto: Reparto;
  fecha: string; // "AAAA-MM-DD"
  created_at: string;
}

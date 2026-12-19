export type TipoMision = "tarea" | "ubicacion";
export type EstadoMision = "pendiente" | "cumplida";

export interface Perfil {
  id: string;
  nombre: string;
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
  created_at: string;
  completed_at: string | null;
}

export interface NuevaMision {
  titulo: string;
  descripcion: string | null;
  tipo: TipoMision;
  para_usuario: string;
  lat: number | null;
  lng: number | null;
}

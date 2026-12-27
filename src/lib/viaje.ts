// Configuración del viaje
export const VIAJE = {
  nombre: "PUNTA CANA",
  inicio: "2026-12-26",
  fin: "2027-01-11",
  centro: [18.5601, -68.3725] as [number, number],
};

export const EMOJIS = [
  // Playa y naturaleza
  "🏖️", "🏝️", "🌊", "🌴", "🌅", "🌄", "☀️", "🌙", "⭐", "🌧️", "🌈", "🐚",
  // Agua y aventura
  "🤿", "🏊", "🏄", "🚤", "⛵", "🛳️", "🚣", "🎣", "🐠", "🐬", "🐢", "🦩",
  // Comida y bebida
  "🍹", "🥥", "🍍", "🥭", "🦞", "🍤", "🍽️", "🍕", "🍔", "🍦", "☕", "🍺", "🥂", "🍾",
  // Salidas y actividades
  "🎉", "💃", "🕺", "🎶", "🎰", "⛳", "🎢", "🧘", "💆", "🛍️", "🗺️", "🏛️",
  // Viaje
  "✈️", "🏨", "🚗", "🚕", "🛵", "📸",
  // Momentos
  "❤️", "😍", "😂", "🥳", "💍", "🎁",
];

const MS_DIA = 86400000;
const aFecha = (s: string) => new Date(`${s}T12:00:00`);

/** Fecha local de hoy en formato AAAA-MM-DD */
export function hoyLocal() {
  const d = new Date();
  const off = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - off).toISOString().slice(0, 10);
}

/** Número de día del viaje (1, 2, 3…) para una fecha */
export function numeroDia(fecha: string) {
  return Math.round((aFecha(fecha).getTime() - aFecha(VIAJE.inicio).getTime()) / MS_DIA) + 1;
}

export const totalDias = () => numeroDia(VIAJE.fin);

/** Lista de todos los días del viaje */
export function diasDelViaje() {
  const out: { fecha: string; numero: number }[] = [];
  for (let i = 0; i < totalDias(); i++) {
    const d = new Date(aFecha(VIAJE.inicio).getTime() + i * MS_DIA);
    out.push({ fecha: d.toISOString().slice(0, 10), numero: i + 1 });
  }
  return out;
}

export function fechaLarga(fecha: string) {
  return aFecha(fecha).toLocaleDateString("es-AR", { weekday: "short", day: "numeric", month: "short" });
}

// Solo se importa desde componentes cargados con ssr:false (Leaflet usa window)
import L from "leaflet";

// Tiles de OpenStreetMap (gratis, sin API key). Se oscurecen con CSS en globals.css
export const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

// Centro por defecto: Buenos Aires (se reemplaza por tu ubicación si das permiso)
export const CENTRO_DEFAULT: [number, number] = [-34.6037, -58.3816];

export function iconoPin(color: string, emoji = "🎯", pulso = false) {
  return L.divIcon({
    className: "",
    html: `<div class="pin-mision ${pulso ? "pin-pulso" : ""}" style="color:${color}"><span>${emoji}</span></div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -34],
  });
}

export const COLORES = {
  recibida: "#ff2fd6",
  enviada: "#22f3ff",
  seleccion: "#ffc533",
  yo: "#3dff8b",
};

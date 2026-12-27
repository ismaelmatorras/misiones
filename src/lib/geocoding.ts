// Buscador de direcciones de OpenStreetMap (Nominatim): gratis, sin API key.
// Uso razonable: solo se consulta al apretar "Buscar" o al tocar el mapa.

export interface ResultadoDireccion {
  lat: number;
  lng: number;
  nombre: string;
}

const BASE = "https://nominatim.openstreetmap.org";

export function acortar(nombre: string) {
  return nombre.split(", ").slice(0, 3).join(", ");
}

/** Busca una dirección. Si se pasa `cerca`, prioriza resultados alrededor de ese punto. */
export async function buscarDireccion(q: string, cerca?: [number, number]): Promise<ResultadoDireccion[]> {
  let url = `${BASE}/search?format=jsonv2&limit=5&accept-language=es&q=${encodeURIComponent(q)}`;
  if (cerca) {
    const [lat, lng] = cerca;
    url += `&viewbox=${lng - 0.6},${lat + 0.6},${lng + 0.6},${lat - 0.6}&bounded=0`;
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error("No se pudo buscar la dirección");
  const data: { lat: string; lon: string; display_name: string }[] = await res.json();
  return data.map((d) => ({ lat: Number(d.lat), lng: Number(d.lon), nombre: d.display_name }));
}

export async function direccionDe(lat: number, lng: number): Promise<string | null> {
  try {
    const url = `${BASE}/reverse?format=jsonv2&zoom=18&accept-language=es&lat=${lat}&lon=${lng}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data: { display_name?: string } = await res.json();
    return data.display_name ? acortar(data.display_name) : null;
  } catch {
    return null;
  }
}

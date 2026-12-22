"use client";

import { useEffect, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, CircleMarker, useMap } from "react-leaflet";
import type { Mision } from "@/lib/types";
import { CENTRO_DEFAULT, COLORES, TILE_ATTRIBUTION, TILE_URL, iconoPin } from "@/lib/mapa";

export default function MapaMisiones({
  misiones,
  miId,
  nombreDe,
  enfocar,
  onCumplir,
}: {
  misiones: Mision[];
  miId: string;
  nombreDe: (id: string) => string;
  enfocar: Mision | null;
  onCumplir: (m: Mision) => void;
}) {
  const [yo, setYo] = useState<[number, number] | null>(null);

  useEffect(() => {
    navigator.geolocation?.getCurrentPosition(
      (p) => setYo([p.coords.latitude, p.coords.longitude]),
      () => {},
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);

  return (
    <div className="relative h-full">
      <MapContainer center={CENTRO_DEFAULT} zoom={13} className="h-full w-full" zoomControl={false}>
        <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
        <Encuadre misiones={misiones} yo={yo} enfocar={enfocar} />

        {yo && (
          <CircleMarker
            center={yo}
            radius={8}
            pathOptions={{ color: COLORES.yo, fillColor: COLORES.yo, fillOpacity: 0.8, weight: 3 }}
          >
            <Popup>Estás acá</Popup>
          </CircleMarker>
        )}

        {misiones.map((m) => {
          const recibida = m.para_usuario === miId;
          return (
            <Marker
              key={m.id}
              position={[m.lat!, m.lng!]}
              icon={iconoPin(recibida ? COLORES.recibida : COLORES.enviada, recibida ? "🎯" : "📤", recibida)}
            >
              <Popup>
                <div className="min-w-44">
                  <p className="font-display text-base font-bold tracking-wide">{m.titulo}</p>
                  {m.descripcion && <p className="my-1 text-sm opacity-80">{m.descripcion}</p>}
                  {m.direccion && <p className="my-1 text-xs opacity-60">📍 {m.direccion}</p>}
                  <p className="text-xs uppercase tracking-widest opacity-50">
                    {recibida ? `De ${nombreDe(m.de_usuario)}` : `Para ${nombreDe(m.para_usuario)}`}
                  </p>
                  <div className="mt-2 flex gap-2">
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lng}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-bold uppercase tracking-widest !text-[#22f3ff]"
                    >
                      Cómo llegar
                    </a>
                    {recibida && m.estado === "aceptada" && (
                      <button
                        onClick={() => onCumplir(m)}
                        className="ml-auto text-xs font-bold uppercase tracking-widest text-[#3dff8b]"
                      >
                        ✔ Cumplida
                      </button>
                    )}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Leyenda */}
      <div className="pointer-events-none absolute left-3 top-3 z-[500] space-y-1 rounded-lg border border-borde bg-noche/85 px-3 py-2 text-xs uppercase tracking-widest">
        <p className="text-neon-rosa">● Para vos</p>
        <p className="text-neon-cian">● Enviadas</p>
        {misiones.length === 0 && <p className="text-white/40">Sin misiones activas</p>}
      </div>
    </div>
  );
}

// Ajusta la vista: a la misión enfocada, o a todos los pines
function Encuadre({
  misiones,
  yo,
  enfocar,
}: {
  misiones: Mision[];
  yo: [number, number] | null;
  enfocar: Mision | null;
}) {
  const map = useMap();
  useEffect(() => {
    if (enfocar?.lat != null && enfocar.lng != null) {
      map.setView([enfocar.lat, enfocar.lng], 16);
      return;
    }
    const puntos: [number, number][] = misiones.map((m) => [m.lat!, m.lng!]);
    if (yo) puntos.push(yo);
    if (puntos.length === 1) map.setView(puntos[0], 15);
    else if (puntos.length > 1) map.fitBounds(puntos, { padding: [50, 50], maxZoom: 16 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, enfocar?.id, misiones.length, yo?.[0]]);
  return null;
}

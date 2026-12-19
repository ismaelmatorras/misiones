"use client";

import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { CENTRO_DEFAULT, COLORES, TILE_ATTRIBUTION, TILE_URL, iconoPin } from "@/lib/mapa";

export default function SelectorUbicacion({
  valor,
  onCambiar,
}: {
  valor: { lat: number; lng: number } | null;
  onCambiar: (v: { lat: number; lng: number }) => void;
}) {
  return (
    <MapContainer center={CENTRO_DEFAULT} zoom={13} className="h-full w-full">
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
      <Interaccion onCambiar={onCambiar} tieneValor={!!valor} />
      {valor && (
        <Marker
          position={[valor.lat, valor.lng]}
          icon={iconoPin(COLORES.seleccion, "📍", true)}
          draggable
          eventHandlers={{
            dragend: (e) => {
              const p = e.target.getLatLng();
              onCambiar({ lat: p.lat, lng: p.lng });
            },
          }}
        />
      )}
    </MapContainer>
  );
}

function Interaccion({
  onCambiar,
  tieneValor,
}: {
  onCambiar: (v: { lat: number; lng: number }) => void;
  tieneValor: boolean;
}) {
  const map = useMap();
  useMapEvents({
    click: (e) => onCambiar({ lat: e.latlng.lat, lng: e.latlng.lng }),
  });
  // Centrar en tu ubicación al abrir
  useEffect(() => {
    if (tieneValor) return;
    navigator.geolocation?.getCurrentPosition(
      (p) => map.setView([p.coords.latitude, p.coords.longitude], 15),
      () => {},
      { timeout: 8000 }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);
  return null;
}

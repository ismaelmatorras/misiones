"use client";

import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { CENTRO_DEFAULT, COLORES, TILE_ATTRIBUTION, TILE_URL, iconoPin } from "@/lib/mapa";

export default function SelectorUbicacion({
  valor,
  onCambiar,
  centro = CENTRO_DEFAULT,
}: {
  valor: { lat: number; lng: number } | null;
  onCambiar: (v: { lat: number; lng: number }) => void;
  centro?: [number, number];
}) {
  return (
    <MapContainer center={valor ? [valor.lat, valor.lng] : centro} zoom={13} className="h-full w-full">
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
      <Interaccion onCambiar={onCambiar} valor={valor} />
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
  valor,
}: {
  onCambiar: (v: { lat: number; lng: number }) => void;
  valor: { lat: number; lng: number } | null;
}) {
  const tieneValor = !!valor;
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
  // Si el punto cambia y queda fuera de la vista (ej: búsqueda), ir hasta ahí
  useEffect(() => {
    if (valor && !map.getBounds().contains([valor.lat, valor.lng])) {
      map.flyTo([valor.lat, valor.lng], 16, { duration: 0.8 });
    }
  }, [map, valor?.lat, valor?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

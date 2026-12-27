"use client";

import { useEffect } from "react";
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from "react-leaflet";
import L from "leaflet";
import type { Recuerdo } from "@/lib/types";
import { TILE_ATTRIBUTION, TILE_URL } from "@/lib/mapa";
import { VIAJE, numeroDia } from "@/lib/viaje";

function iconoRecuerdo(emoji: string, activo: boolean) {
  return L.divIcon({
    className: "",
    html: `<div class="pin-recuerdo ${activo ? "pin-recuerdo-activo" : ""}"><span>${emoji}</span></div>`,
    iconSize: [40, 40],
    iconAnchor: [20, 40],
  });
}

export default function MapaRecuerdos({
  recuerdos,
  seleccionado,
  onSeleccionar,
}: {
  recuerdos: Recuerdo[]; // ya ordenados cronológicamente
  seleccionado: Recuerdo | null;
  onSeleccionar: (r: Recuerdo) => void;
}) {
  const recorrido = recuerdos.map((r) => [r.lat, r.lng] as [number, number]);

  return (
    <MapContainer center={VIAJE.centro} zoom={12} className="h-full w-full" zoomControl={false}>
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
      <Encuadre recuerdos={recuerdos} seleccionado={seleccionado} />
      {recorrido.length > 1 && (
        <>
          <Polyline positions={recorrido} pathOptions={{ color: "#ff2fd6", weight: 6, opacity: 0.25 }} />
          <Polyline positions={recorrido} pathOptions={{ color: "#ff2fd6", weight: 2, dashArray: "6 8" }} />
        </>
      )}
      {recuerdos.map((r) => (
        <Marker
          key={r.id}
          position={[r.lat, r.lng]}
          icon={iconoRecuerdo(r.emoji, seleccionado?.id === r.id)}
          eventHandlers={{ click: () => onSeleccionar(r) }}
        >
          <Tooltip direction="top" offset={[0, -38]}>
            Día {numeroDia(r.fecha)} · {r.titulo}
          </Tooltip>
        </Marker>
      ))}
    </MapContainer>
  );
}

function Encuadre({ recuerdos, seleccionado }: { recuerdos: Recuerdo[]; seleccionado: Recuerdo | null }) {
  const map = useMap();
  const clave = recuerdos.map((r) => r.id).join(",");
  useEffect(() => {
    if (seleccionado) {
      map.flyTo([seleccionado.lat, seleccionado.lng], Math.max(map.getZoom(), 14), { duration: 0.6 });
      return;
    }
    if (recuerdos.length === 1) map.setView([recuerdos[0].lat, recuerdos[0].lng], 14);
    else if (recuerdos.length > 1)
      map.fitBounds(
        recuerdos.map((r) => [r.lat, r.lng] as [number, number]),
        { padding: [60, 60], maxZoom: 15 }
      );
    else map.setView(VIAJE.centro, 12);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, clave, seleccionado?.id]);
  return null;
}

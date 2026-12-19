"use client";

import type { Mision } from "@/lib/types";

export default function TarjetaMision({
  mision: m,
  esRecibida,
  otroNombre,
  onCambiarEstado,
  onBorrar,
  onVerMapa,
}: {
  mision: Mision;
  esRecibida: boolean;
  otroNombre: string;
  onCambiarEstado: () => void;
  onBorrar?: () => void;
  onVerMapa?: () => void;
}) {
  const cumplida = m.estado === "cumplida";
  const color = m.tipo === "ubicacion" ? "border-neon-ambar" : esRecibida ? "border-neon-rosa" : "border-neon-cian";

  return (
    <li
      className={`rounded-xl border-l-4 ${color} border-y border-r border-y-borde border-r-borde bg-panel/90 p-4 transition ${
        cumplida ? "opacity-50" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-2xl">{m.tipo === "ubicacion" ? "📍" : "🎯"}</span>
        <div className="min-w-0 flex-1">
          <h3 className={`font-display text-lg font-bold leading-tight tracking-wide ${cumplida ? "line-through" : ""}`}>
            {m.titulo}
          </h3>
          {m.descripcion && <p className="mt-1 text-sm text-white/70">{m.descripcion}</p>}
          <p className="mt-2 text-[11px] uppercase tracking-widest text-white/40">
            {esRecibida ? `De ${otroNombre}` : `Para ${otroNombre}`} · {fecha(m.created_at)}
            {cumplida && m.completed_at && ` · ✔ ${fecha(m.completed_at)}`}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {esRecibida && (
          <button
            onClick={onCambiarEstado}
            className={`rounded-md border px-3 py-1.5 font-display text-sm font-bold tracking-widest transition active:scale-95 ${
              cumplida
                ? "border-borde text-white/50"
                : "border-neon-verde bg-neon-verde/10 text-neon-verde glow-verde"
            }`}
          >
            {cumplida ? "DESHACER" : "✔ MISIÓN CUMPLIDA"}
          </button>
        )}
        {!esRecibida && (
          <span
            className={`rounded-md px-2 py-1 font-display text-xs font-bold tracking-widest ${
              cumplida ? "text-neon-verde" : "text-neon-ambar"
            }`}
          >
            {cumplida ? "✔ CUMPLIDA" : "⏳ EN CURSO"}
          </span>
        )}
        {onVerMapa && !cumplida && (
          <button
            onClick={onVerMapa}
            className="rounded-md border border-neon-ambar/60 px-3 py-1.5 font-display text-sm font-bold tracking-widest text-neon-ambar"
          >
            VER EN MAPA
          </button>
        )}
        {onBorrar && (
          <button onClick={onBorrar} className="ml-auto px-2 text-xs uppercase tracking-widest text-white/30 hover:text-neon-rosa">
            Borrar
          </button>
        )}
      </div>
    </li>
  );
}

function fecha(iso: string) {
  return new Date(iso).toLocaleString("es-AR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

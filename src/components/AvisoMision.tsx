"use client";

import { useEffect } from "react";
import type { Mision } from "@/lib/types";

export type Aviso = {
  tipo: "nueva" | "cumplida" | "aceptada" | "rechazada" | "fallida" | "agotada";
  mision: Mision;
  quien: string;
};

const ESTILOS = {
  nueva: { etiqueta: "★ NUEVA MISIÓN ★", borde: "border-neon-rosa glow-rosa", texto: "texto-neon-rosa", linea: (q: string) => `De ${q}` },
  cumplida: { etiqueta: "✔ MISIÓN CUMPLIDA", borde: "border-neon-verde glow-verde", texto: "text-neon-verde", linea: (q: string) => `${q} la completó` },
  aceptada: { etiqueta: "▶ MISIÓN ACEPTADA", borde: "border-neon-cian glow-cian", texto: "texto-neon-cian", linea: (q: string) => `${q} la aceptó` },
  agotada: { etiqueta: "⏱ TIEMPO AGOTADO", borde: "border-neon-rosa glow-rosa", texto: "texto-neon-rosa", linea: () => "Misión fallida" },
  fallida: { etiqueta: "✖ MISIÓN FALLIDA", borde: "border-neon-rosa glow-rosa", texto: "texto-neon-rosa", linea: (q: string) => `${q} no pudo cumplirla` },
  rechazada: { etiqueta: "✖ MISIÓN RECHAZADA", borde: "border-neon-rosa glow-rosa", texto: "texto-neon-rosa", linea: (q: string) => `${q} la rechazó` },
} as const;

export default function AvisoMision({
  aviso,
  onVer,
  onCerrar,
}: {
  aviso: Aviso;
  onVer: () => void;
  onCerrar: () => void;
}) {
  const { mision, tipo, quien } = aviso;
  const e = ESTILOS[tipo];

  useEffect(() => {
    const t = setTimeout(onCerrar, 8000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mision.id, tipo]);

  return (
    <div className="fixed inset-x-3 top-[max(env(safe-area-inset-top),0.75rem)] z-[1000] aviso-entrar sm:left-auto sm:w-96">
      <div className={`rounded-xl border-2 bg-noche/95 p-4 backdrop-blur ${e.borde}`}>
        <p className={`font-display text-xs font-bold tracking-[0.3em] ${e.texto}`}>{e.etiqueta}</p>
        <div className="mt-2 flex items-center gap-3">
          <span className="text-3xl">{mision.tipo === "ubicacion" ? "📍" : "🎯"}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-xl font-bold tracking-wide">{mision.titulo}</p>
            <p className="text-xs uppercase tracking-widest text-white/50">{e.linea(quien)}</p>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <button
            onClick={onVer}
            className="flex-1 rounded-md border border-neon-cian bg-neon-cian/10 py-2 font-display font-bold tracking-widest text-neon-cian"
          >
            VER
          </button>
          <button onClick={onCerrar} className="px-4 text-xs uppercase tracking-widest text-white/40">
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect } from "react";
import type { Mision } from "@/lib/types";

export default function AvisoMision({
  mision,
  deNombre,
  onVer,
  onCerrar,
}: {
  mision: Mision;
  deNombre: string;
  onVer: () => void;
  onCerrar: () => void;
}) {
  useEffect(() => {
    const t = setTimeout(onCerrar, 8000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mision.id]);

  return (
    <div className="fixed inset-x-3 top-[max(env(safe-area-inset-top),0.75rem)] z-[1000] aviso-entrar">
      <div className="rounded-xl border-2 border-neon-rosa bg-noche/95 p-4 glow-rosa backdrop-blur">
        <p className="font-display text-xs font-bold tracking-[0.3em] texto-neon-rosa">
          ★ NUEVA MISIÓN ★
        </p>
        <div className="mt-2 flex items-center gap-3">
          <span className="text-3xl">{mision.tipo === "ubicacion" ? "📍" : "🎯"}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-xl font-bold tracking-wide">{mision.titulo}</p>
            <p className="text-xs uppercase tracking-widest text-white/50">De {deNombre}</p>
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

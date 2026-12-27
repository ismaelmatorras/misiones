"use client";

import { useState } from "react";
import type { Recuerdo } from "@/lib/types";
import { fechaLarga, numeroDia } from "@/lib/viaje";

export default function RecuerdoDetalle({
  recuerdo: r,
  urls,
  esAdmin,
  onCerrar,
  onEditar,
  onBorrar,
}: {
  recuerdo: Recuerdo;
  urls: Record<string, string>;
  esAdmin: boolean;
  onCerrar: () => void;
  onEditar: () => void;
  onBorrar: () => void;
}) {
  const [ampliada, setAmpliada] = useState<string | null>(null);

  return (
    <div className="fixed inset-0 z-[850] flex items-end bg-black/60 backdrop-blur-sm sm:items-center sm:justify-center" onClick={onCerrar}>
      <article
        onClick={(e) => e.stopPropagation()}
        className="recuerdo-entrar max-h-[90dvh] w-full overflow-y-auto rounded-t-2xl border-t-2 border-neon-ambar bg-panel pb-[max(env(safe-area-inset-bottom),1.25rem)] sm:max-w-lg sm:rounded-2xl sm:border-2"
      >
        {/* Fotos */}
        {r.fotos.length > 0 && (
          <div className="flex snap-x snap-mandatory overflow-x-auto">
            {r.fotos.map((ruta) => (
              <button
                key={ruta}
                onClick={() => setAmpliada(urls[ruta])}
                className="relative aspect-[4/3] w-full shrink-0 snap-center bg-noche"
              >
                {urls[ruta] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={urls[ruta]} alt={r.titulo} className="h-full w-full object-cover" />
                ) : (
                  <div className="h-full w-full animate-pulse bg-noche" />
                )}
              </button>
            ))}
          </div>
        )}
        {r.fotos.length > 1 && (
          <p className="mt-1 text-center text-xs uppercase tracking-widest text-white/30">
            ← deslizá para ver las {r.fotos.length} fotos →
          </p>
        )}

        <div className="p-5">
          <p className="font-display text-xs font-bold tracking-[0.3em] text-neon-ambar">
            DÍA {numeroDia(r.fecha)} · {fechaLarga(r.fecha).toUpperCase()}
          </p>
          <h2 className="mt-1 flex items-start gap-2 font-display text-2xl font-bold leading-tight tracking-wide">
            <span>{r.emoji}</span>
            <span>{r.titulo}</span>
          </h2>
          {r.puntaje && (
            <p className="mt-1 text-lg tracking-widest text-neon-ambar">
              {"★".repeat(r.puntaje)}
              <span className="text-white/15">{"★".repeat(5 - r.puntaje)}</span>
            </p>
          )}
          {r.lugar && <p className="mt-2 text-sm text-white/50">📍 {r.lugar}</p>}
          {r.texto && <p className="mt-3 whitespace-pre-line leading-relaxed text-white/85">{r.texto}</p>}

          <div className="mt-5 flex items-center gap-3">
            <button
              onClick={onCerrar}
              className="flex-1 rounded-lg border border-neon-cian bg-neon-cian/10 py-2.5 font-display font-bold tracking-widest text-neon-cian"
            >
              CERRAR
            </button>
            {esAdmin && (
              <>
                <button onClick={onEditar} className="px-2 text-xs font-bold uppercase tracking-widest text-white/50">
                  Editar
                </button>
                <button onClick={onBorrar} className="px-2 text-xs font-bold uppercase tracking-widest text-neon-rosa/70">
                  Borrar
                </button>
              </>
            )}
          </div>
        </div>
      </article>

      {ampliada && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            setAmpliada(null);
          }}
          className="fixed inset-0 z-[860] grid place-items-center bg-black/95"
          aria-label="Cerrar foto"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={ampliada} alt="" className="max-h-full max-w-full object-contain" />
        </button>
      )}
    </div>
  );
}

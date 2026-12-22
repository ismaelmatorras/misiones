"use client";

import { useEffect } from "react";
import type { Mision } from "@/lib/types";

/** Pantalla completa al terminar una misión: "MISIÓN SUPERADA" (dorado) o "MISIÓN FALLIDA" (rojo). */
export default function MisionSuperada({
  mision,
  tipo = "superada",
  onCerrar,
}: {
  mision: Mision;
  tipo?: "superada" | "fallida";
  onCerrar: () => void;
}) {
  const superada = tipo === "superada";

  useEffect(() => {
    const t = setTimeout(onCerrar, superada ? 4800 : 3200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mision.id, tipo]);

  const color = superada ? "text-neon-ambar" : "text-[#ff3b5c]";
  const linea = superada ? "bg-neon-ambar/70" : "bg-[#ff3b5c]/70";

  return (
    <button
      onClick={onCerrar}
      aria-label="Cerrar"
      className={`fixed inset-0 z-[1100] grid place-items-center backdrop-blur-sm superada-fondo ${
        superada ? "bg-black/80" : "bg-[#1a0006]/85"
      }`}
    >
      <div className="w-full px-6 text-center">
        <div className={`mx-auto h-px max-w-md superada-franja ${linea}`} />
        <p
          className={`my-5 font-display text-5xl font-bold leading-none tracking-[0.12em] sm:text-7xl ${color} ${
            superada ? "superada-titulo" : "fallida-titulo"
          }`}
        >
          MISIÓN
          <br />
          {superada ? "SUPERADA" : "FALLIDA"}
        </p>
        <div className={`mx-auto h-px max-w-md superada-franja ${linea}`} />
        <p className="superada-sub mt-5 font-display text-xl font-semibold tracking-widest text-white">
          {mision.titulo}
        </p>
        <p
          className={`superada-sub mt-2 font-display text-lg font-bold tracking-[0.3em] ${
            superada ? "text-neon-verde" : "text-white/50"
          }`}
        >
          {superada ? "+ RESPETO" : "- RESPETO"}
        </p>
      </div>
    </button>
  );
}

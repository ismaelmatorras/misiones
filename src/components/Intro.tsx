"use client";

import { useEffect, useState } from "react";
import { prepararAudio, sonidoIntro } from "@/lib/sonidos";

/**
 * Pantalla de inicio estilo "pantalla de carga" de videojuego, con la imagen de portada.
 * - auto=false: espera un toque ("TOCÁ PARA EMPEZAR"), porque el navegador no deja sonar sin interacción.
 * - auto=true: arranca sola (recién se hizo login, el audio ya está habilitado).
 */
export default function Intro({ auto, onEntrar }: { auto: boolean; onEntrar: () => void }) {
  const [fase, setFase] = useState<"esperando" | "saliendo">("esperando");

  function empezar() {
    if (fase !== "esperando") return;
    prepararAudio();
    sonidoIntro();
    setFase("saliendo");
  }

  useEffect(() => {
    if (auto) {
      const t = setTimeout(empezar, 900);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);

  useEffect(() => {
    if (fase === "saliendo") {
      const t = setTimeout(onEntrar, 1400);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fase]);

  const saliendo = fase === "saliendo";

  return (
    <button
      onClick={empezar}
      className={`fixed inset-0 z-[1200] overflow-hidden bg-black ${saliendo ? "intro-salida" : ""}`}
      aria-label="Empezar"
    >
      {/* Fondo: la misma imagen desenfocada (rellena pantallas anchas) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/intro.jpg"
        alt=""
        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-2xl"
      />
      {/* Imagen principal con zoom lento */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/intro.jpg"
        alt="Portada"
        className={`absolute inset-0 h-full w-full object-cover object-top sm:object-contain ${
          saliendo ? "intro-img-salida" : "intro-img"
        }`}
      />

      <div className="intro-scanlines pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black via-black/70 to-transparent" />

      {/* Textos abajo */}
      <div className="absolute inset-x-0 bottom-0 px-6 pb-[max(env(safe-area-inset-bottom),2.5rem)] text-center">
        <h1 className="intro-logo font-display text-4xl font-bold tracking-[0.3em] texto-neon-rosa sm:text-5xl">
          MISIONES
        </h1>
        <p className="intro-sub mt-1 text-xs uppercase tracking-[0.5em] text-neon-cian">Agenda de operaciones</p>
        <p
          className={`mt-6 font-display text-lg font-bold tracking-[0.35em] text-white ${
            auto || saliendo ? "opacity-0" : "intro-tocar"
          }`}
        >
          TOCÁ PARA EMPEZAR
        </p>
      </div>

      {saliendo && <div className="intro-flash pointer-events-none absolute inset-0 bg-white" />}
    </button>
  );
}

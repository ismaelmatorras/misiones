"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import type { NuevaMision, Perfil, TipoMision } from "@/lib/types";

const SelectorUbicacion = dynamic(() => import("./SelectorUbicacion"), {
  ssr: false,
  loading: () => <div className="h-full animate-pulse bg-panel" />,
});

export default function NuevaMisionModal({
  perfiles,
  miId,
  onCerrar,
  onCrear,
}: {
  perfiles: Perfil[];
  miId: string;
  onCerrar: () => void;
  onCrear: (m: NuevaMision) => Promise<void>;
}) {
  // Por defecto, la otra persona; si no hay nadie más, a uno mismo
  const otros = perfiles.filter((p) => p.id !== miId);
  const destinatarios = [...otros, ...perfiles.filter((p) => p.id === miId)];

  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [tipo, setTipo] = useState<TipoMision>("tarea");
  const [para, setPara] = useState(destinatarios[0]?.id ?? miId);
  const [punto, setPunto] = useState<{ lat: number; lng: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (tipo === "ubicacion" && !punto) {
      setError("Tocá el mapa para marcar el punto de la misión.");
      return;
    }
    setEnviando(true);
    setError(null);
    try {
      await onCrear({
        titulo: titulo.trim(),
        descripcion: descripcion.trim() || null,
        tipo,
        para_usuario: para,
        lat: tipo === "ubicacion" ? punto!.lat : null,
        lng: tipo === "ubicacion" ? punto!.lng : null,
      });
      onCerrar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la misión");
      setEnviando(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[900] flex items-end bg-black/70 backdrop-blur-sm sm:items-center sm:justify-center">
      <form
        onSubmit={enviar}
        className="flex max-h-[92dvh] w-full flex-col overflow-y-auto rounded-t-2xl border-t-2 border-neon-rosa bg-panel p-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] sm:max-w-lg sm:rounded-2xl sm:border-2"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold tracking-[0.2em] texto-neon-rosa">NUEVA MISIÓN</h2>
          <button type="button" onClick={onCerrar} className="text-2xl text-white/40" aria-label="Cerrar">
            ×
          </button>
        </div>

        {/* Tipo */}
        <div className="mb-4 grid grid-cols-2 gap-2">
          {(
            [
              ["tarea", "🎯", "Tarea"],
              ["ubicacion", "📍", "Con ubicación"],
            ] as const
          ).map(([valor, icono, texto]) => (
            <button
              key={valor}
              type="button"
              onClick={() => setTipo(valor)}
              className={`rounded-lg border py-3 font-display font-bold tracking-widest transition ${
                tipo === valor
                  ? "border-neon-cian bg-neon-cian/10 text-neon-cian glow-cian"
                  : "border-borde text-white/50"
              }`}
            >
              <span className="mr-1">{icono}</span> {texto.toUpperCase()}
            </button>
          ))}
        </div>

        <label className="mb-3 block">
          <span className="mb-1 block text-xs uppercase tracking-widest text-white/50">Título</span>
          <input
            required
            maxLength={120}
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ej: Comprar pan en la panadería"
            className="w-full rounded-lg border border-borde bg-noche px-3 py-2.5 outline-none focus:border-neon-cian"
          />
        </label>

        <label className="mb-3 block">
          <span className="mb-1 block text-xs uppercase tracking-widest text-white/50">Detalles</span>
          <textarea
            rows={2}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            className="w-full resize-none rounded-lg border border-borde bg-noche px-3 py-2.5 outline-none focus:border-neon-cian"
          />
        </label>

        <label className="mb-3 block">
          <span className="mb-1 block text-xs uppercase tracking-widest text-white/50">Asignar a</span>
          <select
            value={para}
            onChange={(e) => setPara(e.target.value)}
            className="w-full rounded-lg border border-borde bg-noche px-3 py-2.5 outline-none focus:border-neon-cian"
          >
            {destinatarios.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
                {p.id === miId ? " (yo)" : ""}
              </option>
            ))}
          </select>
        </label>

        {tipo === "ubicacion" && (
          <div className="mb-3">
            <span className="mb-1 block text-xs uppercase tracking-widest text-white/50">
              {punto ? "Punto marcado (podés arrastrarlo)" : "Tocá el mapa para marcar el punto"}
            </span>
            <div className="h-64 overflow-hidden rounded-lg border border-neon-ambar/60">
              <SelectorUbicacion valor={punto} onCambiar={setPunto} />
            </div>
          </div>
        )}

        {error && <p className="mb-3 text-sm text-neon-rosa">{error}</p>}

        <button
          disabled={enviando}
          className="mt-1 w-full rounded-lg border-2 border-neon-rosa bg-neon-rosa/10 py-3 font-display text-lg font-bold tracking-[0.2em] text-neon-rosa glow-rosa transition active:scale-95 disabled:opacity-50"
        >
          {enviando ? "ENVIANDO…" : "ENVIAR MISIÓN"}
        </button>
      </form>
    </div>
  );
}

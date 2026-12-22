"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import type { NuevaMision, Perfil, TipoMision } from "@/lib/types";
import { acortar, buscarDireccion, direccionDe, type ResultadoDireccion } from "@/lib/geocoding";

const SelectorUbicacion = dynamic(() => import("./SelectorUbicacion"), {
  ssr: false,
  loading: () => <div className="h-full animate-pulse bg-panel" />,
});

// "2026-12-22T18:30" en hora local, para <input type="datetime-local">
function aLocalInput(d: Date) {
  const off = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - off).toISOString().slice(0, 16);
}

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
  const otros = perfiles.filter((p) => p.id !== miId);
  const destinatarios = [...otros, ...perfiles.filter((p) => p.id === miId)];

  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [tipo, setTipo] = useState<TipoMision>("tarea");
  const [para, setPara] = useState(destinatarios[0]?.id ?? miId);

  // Ubicación
  const [punto, setPunto] = useState<{ lat: number; lng: number } | null>(null);
  const [direccion, setDireccion] = useState("");
  const [resultados, setResultados] = useState<ResultadoDireccion[]>([]);
  const [buscando, setBuscando] = useState(false);

  // Horario
  const [conHorario, setConHorario] = useState(false);
  const [desde, setDesde] = useState("14:00");
  const [hasta, setHasta] = useState("18:00");

  // Deadline
  const [conLimite, setConLimite] = useState(false);
  const [vence, setVence] = useState(() => aLocalInput(new Date(Date.now() + 3 * 3600_000)));

  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function buscar() {
    if (!direccion.trim()) return;
    setBuscando(true);
    setError(null);
    try {
      const r = await buscarDireccion(direccion.trim());
      setResultados(r);
      if (r.length === 0) setError("No encontré esa dirección. Probá agregando la ciudad.");
    } catch {
      setError("No se pudo buscar la dirección. Probá de nuevo.");
    }
    setBuscando(false);
  }

  function elegir(r: ResultadoDireccion) {
    setPunto({ lat: r.lat, lng: r.lng });
    setDireccion(acortar(r.nombre));
    setResultados([]);
  }

  async function tocarMapa(p: { lat: number; lng: number }) {
    setPunto(p);
    setResultados([]);
    const d = await direccionDe(p.lat, p.lng);
    if (d) setDireccion(d);
  }

  function sumarHoras(h: number) {
    setVence(aLocalInput(new Date(Date.now() + h * 3600_000)));
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (tipo === "ubicacion" && !punto) {
      setError("Buscá una dirección o tocá el mapa para marcar el punto.");
      return;
    }
    let venceIso: string | null = null;
    if (conLimite) {
      const fecha = new Date(vence);
      if (isNaN(fecha.getTime()) || fecha.getTime() <= Date.now()) {
        setError("El tiempo límite tiene que ser en el futuro.");
        return;
      }
      venceIso = fecha.toISOString();
    }
    setEnviando(true);
    setError(null);
    try {
      await onCrear({
        titulo: titulo.trim(),
        descripcion: descripcion.trim() || null,
        tipo,
        para_usuario: para,
        // Si te la mandás a vos, ya queda aceptada
        estado: para === miId ? "aceptada" : "pendiente",
        lat: tipo === "ubicacion" ? punto!.lat : null,
        lng: tipo === "ubicacion" ? punto!.lng : null,
        direccion: tipo === "ubicacion" ? direccion.trim() || null : null,
        hora_desde: conHorario ? desde : null,
        hora_hasta: conHorario ? hasta : null,
        vence_at: venceIso,
      });
      onCerrar();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la misión");
      setEnviando(false);
    }
  }

  const campo =
    "w-full rounded-lg border border-borde bg-noche px-3 py-2.5 outline-none focus:border-neon-cian";
  const etiqueta = "mb-1 block text-xs uppercase tracking-widest text-white/50";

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
          <span className={etiqueta}>Título</span>
          <input
            required
            maxLength={120}
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ej: Comprar pan en la panadería"
            className={campo}
          />
        </label>

        <label className="mb-3 block">
          <span className={etiqueta}>Detalles</span>
          <textarea
            rows={2}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            className={`${campo} resize-none`}
          />
        </label>

        <label className="mb-3 block">
          <span className={etiqueta}>Asignar a</span>
          <select value={para} onChange={(e) => setPara(e.target.value)} className={campo}>
            {destinatarios.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
                {p.id === miId ? " (yo)" : ""}
              </option>
            ))}
          </select>
        </label>

        {/* Ubicación */}
        {tipo === "ubicacion" && (
          <div className="mb-3">
            <span className={etiqueta}>Dirección</span>
            <div className="flex gap-2">
              <input
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    buscar();
                  }
                }}
                placeholder="Ej: Av. Corrientes 1500, CABA"
                className={campo}
              />
              <button
                type="button"
                onClick={buscar}
                disabled={buscando}
                className="shrink-0 rounded-lg border border-neon-ambar/70 px-3 font-display font-bold tracking-widest text-neon-ambar disabled:opacity-50"
              >
                {buscando ? "…" : "BUSCAR"}
              </button>
            </div>
            {resultados.length > 0 && (
              <ul className="mt-2 overflow-hidden rounded-lg border border-borde">
                {resultados.map((r, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => elegir(r)}
                      className="w-full border-b border-borde bg-noche px-3 py-2 text-left text-sm text-white/80 last:border-b-0 hover:bg-neon-ambar/10"
                    >
                      📍 {r.nombre}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <span className="mb-1 mt-3 block text-xs uppercase tracking-widest text-white/40">
              {punto ? "Punto marcado · podés arrastrarlo" : "…o tocá el mapa para marcar el punto"}
            </span>
            <div className="h-56 overflow-hidden rounded-lg border border-neon-ambar/60">
              <SelectorUbicacion valor={punto} onCambiar={tocarMapa} />
            </div>
          </div>
        )}

        {/* Horario */}
        <div className="mb-3 rounded-lg border border-borde p-3">
          <label className="flex items-center gap-2 text-xs uppercase tracking-widest text-white/60">
            <input
              type="checkbox"
              checked={conHorario}
              onChange={(e) => setConHorario(e.target.checked)}
              className="accent-[#22f3ff]"
            />
            🕑 Rango horario
          </label>
          {conHorario && (
            <>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label>
                  <span className={etiqueta}>Desde</span>
                  <input type="time" required value={desde} onChange={(e) => setDesde(e.target.value)} className={campo} />
                </label>
                <label>
                  <span className={etiqueta}>Hasta</span>
                  <input type="time" required value={hasta} onChange={(e) => setHasta(e.target.value)} className={campo} />
                </label>
              </div>
              {hasta < desde && (
                <p className="mt-1 text-xs text-white/40">Cruza la medianoche (ej: 21 a 5).</p>
              )}
            </>
          )}
        </div>

        {/* Deadline */}
        <div className="mb-3 rounded-lg border border-borde p-3">
          <label className="flex items-center gap-2 text-xs uppercase tracking-widest text-white/60">
            <input
              type="checkbox"
              checked={conLimite}
              onChange={(e) => setConLimite(e.target.checked)}
              className="accent-[#ffc533]"
            />
            ⏱ Tiempo límite
          </label>
          {conLimite && (
            <>
              <input
                type="datetime-local"
                required
                value={vence}
                onChange={(e) => setVence(e.target.value)}
                className={`${campo} mt-2`}
              />
              <div className="mt-2 flex gap-2">
                {[1, 3, 24].map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => sumarHoras(h)}
                    className="rounded-md border border-neon-ambar/50 px-3 py-1 font-display text-sm font-bold tracking-widest text-neon-ambar"
                  >
                    +{h} H
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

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

"use client";

import type { Mision, Perfil } from "@/lib/types";
import { esFallida, estaActiva } from "@/lib/tiempo";

interface Stats {
  perfil: Perfil;
  recibidas: number;
  activas: number;
  cumplidas: number;
  aTiempo: number;
  fallidas: number;
  rechazadas: number;
  enviadas: number;
  exito: number | null;
}

function calcular(perfil: Perfil, misiones: Mision[], ahora: number): Stats {
  const recibidas = misiones.filter((m) => m.para_usuario === perfil.id);
  const cumplidas = recibidas.filter((m) => m.estado === "cumplida");
  const fallidas = recibidas.filter((m) => esFallida(m, ahora)).length;
  const aTiempo = cumplidas.filter(
    (m) => m.vence_at && m.completed_at && new Date(m.completed_at) <= new Date(m.vence_at)
  ).length;
  const cerradas = cumplidas.length + fallidas;
  return {
    perfil,
    recibidas: recibidas.length,
    activas: recibidas.filter((m) => estaActiva(m, ahora)).length,
    cumplidas: cumplidas.length,
    aTiempo,
    fallidas,
    rechazadas: recibidas.filter((m) => m.estado === "rechazada").length,
    enviadas: misiones.filter((m) => m.de_usuario === perfil.id).length,
    exito: cerradas > 0 ? Math.round((cumplidas.length / cerradas) * 100) : null,
  };
}

export default function Dashboard({
  misiones,
  perfiles,
  miId,
  ahora,
}: {
  misiones: Mision[];
  perfiles: Perfil[];
  miId: string;
  ahora: number;
}) {
  // Yo primero, después el resto
  const orden = [...perfiles].sort((a, b) => (a.id === miId ? -1 : b.id === miId ? 1 : 0));
  const stats = orden.map((p) => calcular(p, misiones, ahora));
  const maxCumplidas = Math.max(0, ...stats.map((s) => s.cumplidas));
  const lider = stats.filter((s) => s.cumplidas === maxCumplidas && maxCumplidas > 0);

  const semana = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const cumplidasSemana = misiones.filter(
    (m) => m.estado === "cumplida" && m.completed_at && new Date(m.completed_at).getTime() > semana
  ).length;

  return (
    <div className="h-full overflow-y-auto px-4 pb-10 pt-4">
      <h2 className="font-display text-xl font-bold tracking-[0.2em] texto-neon-cian">ESTADÍSTICAS</h2>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <Total valor={misiones.length} texto="Misiones totales" />
        <Total valor={cumplidasSemana} texto="Cumplidas esta semana" />
      </div>

      <div className="mt-4 space-y-4">
        {stats.map((s) => {
          const esLider = lider.length === 1 && lider[0].perfil.id === s.perfil.id;
          return (
            <section
              key={s.perfil.id}
              className={`rounded-xl border bg-panel/90 p-4 ${
                s.perfil.id === miId ? "border-neon-cian/50" : "border-neon-rosa/50"
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold tracking-widest">
                  {esLider && "👑 "}
                  {s.perfil.nombre.toUpperCase()}
                  {s.perfil.id === miId && <span className="ml-2 text-xs text-white/40">(VOS)</span>}
                </h3>
                <span className="font-display text-2xl font-bold text-neon-verde">
                  {s.exito == null ? "—" : `${s.exito}%`}
                </span>
              </div>
              <p className="text-right text-[0.7rem] uppercase tracking-widest text-white/40">Tasa de éxito</p>

              {/* Barra cumplidas vs fallidas */}
              <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-white/5">
                <div className="bg-neon-verde" style={{ width: `${pct(s.cumplidas, s.recibidas)}%` }} />
                <div className="bg-neon-rosa" style={{ width: `${pct(s.fallidas, s.recibidas)}%` }} />
                <div className="bg-neon-ambar" style={{ width: `${pct(s.activas, s.recibidas)}%` }} />
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <Dato valor={s.activas} texto="Activas" color="text-neon-ambar" />
                <Dato valor={s.cumplidas} texto="Cumplidas" color="text-neon-verde" />
                <Dato valor={s.fallidas} texto="Fallidas" color="text-neon-rosa" />
                <Dato valor={s.aTiempo} texto="A tiempo" color="text-neon-cian" />
                <Dato valor={s.rechazadas} texto="Rechazadas" color="text-white/60" />
                <Dato valor={s.enviadas} texto="Enviadas" color="text-white/60" />
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

const pct = (n: number, total: number) => (total ? (n / total) * 100 : 0);

function Total({ valor, texto }: { valor: number; texto: string }) {
  return (
    <div className="rounded-xl border border-borde bg-panel/90 p-3 text-center">
      <p className="font-display text-3xl font-bold texto-neon-rosa">{valor}</p>
      <p className="text-[0.7rem] uppercase tracking-widest text-white/40">{texto}</p>
    </div>
  );
}

function Dato({ valor, texto, color }: { valor: number; texto: string; color: string }) {
  return (
    <div className="rounded-lg bg-noche/60 py-2">
      <p className={`font-display text-2xl font-bold ${color}`}>{valor}</p>
      <p className="text-[0.7rem] uppercase tracking-widest text-white/40">{texto}</p>
    </div>
  );
}

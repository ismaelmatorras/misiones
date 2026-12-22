"use client";

import type { Mision } from "@/lib/types";
import { enHorario, esFallida, fechaCorta, formatoCuenta, horaCorta } from "@/lib/tiempo";

export default function TarjetaMision({
  mision: m,
  ahora,
  esRecibida,
  otroNombre,
  onAceptar,
  onRechazar,
  onCumplir,
  onDeshacer,
  onFallar,
  onBorrar,
  onVerMapa,
}: {
  mision: Mision;
  ahora: number;
  esRecibida: boolean;
  otroNombre: string;
  onAceptar: () => void;
  onRechazar: () => void;
  onCumplir: () => void;
  onDeshacer: () => void;
  onFallar: () => void;
  onBorrar?: () => void;
  onVerMapa?: () => void;
}) {
  const fallida = esFallida(m, ahora);
  const terminada = fallida || m.estado === "cumplida" || m.estado === "rechazada";
  const horario = enHorario(m, ahora);
  const restante = m.vence_at ? new Date(m.vence_at).getTime() - ahora : null;
  const urgente = restante != null && restante < 60 * 60 * 1000;
  const color = fallida
    ? "border-l-neon-rosa"
    : m.tipo === "ubicacion"
      ? "border-l-neon-ambar"
      : esRecibida
        ? "border-l-neon-rosa"
        : "border-l-neon-cian";

  return (
    <li
      className={`rounded-xl border border-borde border-l-4 ${color} bg-panel/90 p-4 transition ${
        terminada ? "opacity-55" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-2xl">{m.tipo === "ubicacion" ? "📍" : "🎯"}</span>
        <div className="min-w-0 flex-1">
          <h3
            className={`font-display text-lg font-bold leading-tight tracking-wide ${
              m.estado === "cumplida" ? "line-through" : ""
            }`}
          >
            {m.titulo}
          </h3>
          {m.descripcion && <p className="mt-1 text-sm text-white/70">{m.descripcion}</p>}

          {/* Datos extra */}
          <div className="mt-2 space-y-1 text-xs">
            {m.direccion && <p className="text-white/60">📍 {m.direccion}</p>}
            {m.hora_desde && m.hora_hasta && (
              <p className="flex flex-wrap items-center gap-2 text-white/60">
                🕑 {horaCorta(m.hora_desde)}–{horaCorta(m.hora_hasta)}
                {!terminada && (
                  <span
                    className={`rounded px-1.5 py-0.5 font-display text-[0.7rem] font-bold tracking-widest ${
                      horario ? "bg-neon-verde/15 text-neon-verde" : "bg-white/5 text-white/40"
                    }`}
                  >
                    {horario ? "ACTIVA AHORA" : "FUERA DE HORARIO"}
                  </span>
                )}
              </p>
            )}
          </div>

          {/* Temporizador grande */}
          {m.vence_at && !terminada && restante != null && (
            <Temporizador
              restante={restante}
              total={new Date(m.vence_at).getTime() - new Date(m.created_at).getTime()}
              urgente={urgente}
            />
          )}

          <p className="mt-2 text-xs uppercase tracking-widest text-white/40">
            {esRecibida ? `De ${otroNombre}` : `Para ${otroNombre}`} · {fechaCorta(m.created_at)}
            {m.estado === "cumplida" && m.completed_at && ` · ✔ ${fechaCorta(m.completed_at)}`}
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {/* Estado / acciones */}
        {fallida ? (
          <>
            <Etiqueta color="text-neon-rosa">✖ MISIÓN FALLIDA</Etiqueta>
            {esRecibida && m.estado === "fallida" && (
              <button onClick={onDeshacer} className="text-xs uppercase tracking-widest text-white/30 hover:text-white">
                Deshacer
              </button>
            )}
          </>
        ) : esRecibida ? (
          <>
            {m.estado === "pendiente" && (
              <>
                <Boton onClick={onAceptar} clase="border-neon-cian bg-neon-cian/10 text-neon-cian glow-cian">
                  ACEPTAR
                </Boton>
                <Boton onClick={onRechazar} clase="border-neon-rosa/60 text-neon-rosa">
                  RECHAZAR
                </Boton>
              </>
            )}
            {m.estado === "aceptada" && (
              <>
                <Boton onClick={onCumplir} clase="border-neon-verde bg-neon-verde/10 text-neon-verde glow-verde">
                  ✔ MISIÓN CUMPLIDA
                </Boton>
                <Boton onClick={onFallar} clase="border-neon-rosa/60 text-neon-rosa">
                  ✖ FALLIDA
                </Boton>
              </>
            )}
            {m.estado === "cumplida" && (
              <>
                <Etiqueta color="text-neon-verde">✔ SUPERADA</Etiqueta>
                <button onClick={onDeshacer} className="text-xs uppercase tracking-widest text-white/30 hover:text-white">
                  Deshacer
                </button>
              </>
            )}
            {m.estado === "rechazada" && (
              <>
                <Etiqueta color="text-neon-rosa">✖ RECHAZADA</Etiqueta>
                <button onClick={onAceptar} className="text-xs uppercase tracking-widest text-white/30 hover:text-white">
                  Aceptar igual
                </button>
              </>
            )}
          </>
        ) : (
          <Etiqueta
            color={
              m.estado === "cumplida"
                ? "text-neon-verde"
                : m.estado === "rechazada"
                  ? "text-neon-rosa"
                  : m.estado === "aceptada"
                    ? "text-neon-cian"
                    : "text-neon-ambar"
            }
          >
            {
              {
                pendiente: "⏳ ESPERANDO RESPUESTA",
                aceptada: "▶ EN CURSO",
                cumplida: "✔ CUMPLIDA",
                rechazada: "✖ RECHAZADA",
                fallida: "✖ FALLIDA",
              }[m.estado]
            }
          </Etiqueta>
        )}

        {onVerMapa && !terminada && (
          <Boton onClick={onVerMapa} clase="border-neon-ambar/60 text-neon-ambar">
            VER EN MAPA
          </Boton>
        )}
        {onBorrar && (
          <button
            onClick={onBorrar}
            className="ml-auto px-2 text-xs uppercase tracking-widest text-white/30 hover:text-neon-rosa"
          >
            Borrar
          </button>
        )}
      </div>
    </li>
  );
}

function Temporizador({ restante, total, urgente }: { restante: number; total: number; urgente: boolean }) {
  const critico = restante < 10 * 60 * 1000;
  const pct = total > 0 ? Math.max(0, Math.min(100, (restante / total) * 100)) : 0;
  const color = urgente ? "text-neon-rosa" : "text-neon-ambar";
  const barra = urgente ? "bg-neon-rosa" : "bg-neon-ambar";
  const borde = urgente ? "border-neon-rosa/60 glow-rosa" : "border-neon-ambar/50";
  return (
    <div className={`mt-3 rounded-lg border bg-noche/70 px-3 py-2 ${borde} ${critico ? "animate-pulse" : ""}`}>
      <div className="flex items-baseline justify-between gap-3">
        <span className={`font-display text-xs font-bold tracking-[0.25em] ${color}`}>⏱ TIEMPO RESTANTE</span>
        <span className={`font-display text-2xl font-bold tabular-nums tracking-wider ${color}`}>
          {formatoCuenta(restante)}
        </span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className={`h-full ${barra} transition-[width] duration-1000 ease-linear`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Boton({ onClick, clase, children }: { onClick: () => void; clase: string; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-md border px-3 py-1.5 font-display text-sm font-bold tracking-widest transition active:scale-95 ${clase}`}
    >
      {children}
    </button>
  );
}

function Etiqueta({ color, children }: { color: string; children: React.ReactNode }) {
  return <span className={`py-1 font-display text-xs font-bold tracking-widest ${color}`}>{children}</span>;
}

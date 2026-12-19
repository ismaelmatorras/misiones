"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { Mision, NuevaMision, Perfil } from "@/lib/types";
import TarjetaMision from "./TarjetaMision";
import NuevaMisionModal from "./NuevaMisionModal";
import AvisoMision from "./AvisoMision";

const MapaMisiones = dynamic(() => import("./MapaMisiones"), {
  ssr: false,
  loading: () => <div className="h-full animate-pulse bg-panel" />,
});

type Pestana = "recibidas" | "enviadas" | "mapa";

export default function Agenda({ session }: { session: Session }) {
  const miId = session.user.id;
  const [perfiles, setPerfiles] = useState<Perfil[]>([]);
  const [misiones, setMisiones] = useState<Mision[]>([]);
  const [pestana, setPestana] = useState<Pestana>("recibidas");
  const [verCumplidas, setVerCumplidas] = useState(false);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [aviso, setAviso] = useState<Mision | null>(null);
  const [enfocar, setEnfocar] = useState<Mision | null>(null);
  const perfilesRef = useRef<Perfil[]>([]);
  perfilesRef.current = perfiles;

  const nombreDe = useCallback(
    (id: string) => perfiles.find((p) => p.id === id)?.nombre ?? "???",
    [perfiles]
  );

  // Carga inicial
  useEffect(() => {
    supabase
      .from("perfiles")
      .select("id, nombre")
      .then(({ data }) => setPerfiles(data ?? []));
    supabase
      .from("misiones")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data }) => setMisiones((data as Mision[]) ?? []));
  }, []);

  // Pedir permiso para notificaciones del navegador (una vez)
  useEffect(() => {
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  // Realtime: RLS hace que solo lleguen las misiones propias
  useEffect(() => {
    const canal = supabase
      .channel("misiones-cambios")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "misiones" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const nueva = payload.new as Mision;
            setMisiones((prev) =>
              prev.some((m) => m.id === nueva.id) ? prev : [nueva, ...prev]
            );
            if (nueva.para_usuario === miId && nueva.de_usuario !== miId) {
              avisarMisionEntrante(nueva, perfilesRef.current);
              setAviso(nueva);
            }
          } else if (payload.eventType === "UPDATE") {
            const act = payload.new as Mision;
            setMisiones((prev) => prev.map((m) => (m.id === act.id ? act : m)));
          } else if (payload.eventType === "DELETE") {
            const id = (payload.old as Partial<Mision>).id;
            setMisiones((prev) => prev.filter((m) => m.id !== id));
          }
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, [miId]);

  const recibidas = useMemo(
    () => misiones.filter((m) => m.para_usuario === miId),
    [misiones, miId]
  );
  const enviadas = useMemo(
    () => misiones.filter((m) => m.de_usuario === miId),
    [misiones, miId]
  );
  const activasConUbicacion = useMemo(
    () =>
      misiones.filter(
        (m) => m.tipo === "ubicacion" && m.estado === "pendiente" && m.lat != null && m.lng != null
      ),
    [misiones]
  );

  async function crear(nueva: NuevaMision) {
    const { data, error } = await supabase
      .from("misiones")
      .insert({ ...nueva, de_usuario: miId })
      .select()
      .single();
    if (error) throw error;
    setMisiones((prev) => (prev.some((m) => m.id === data.id) ? prev : [data as Mision, ...prev]));
    setPestana("enviadas");
  }

  async function cambiarEstado(m: Mision) {
    const estado = m.estado === "pendiente" ? "cumplida" : "pendiente";
    const { data, error } = await supabase
      .from("misiones")
      .update({ estado })
      .eq("id", m.id)
      .select()
      .single();
    if (!error && data) setMisiones((prev) => prev.map((x) => (x.id === m.id ? (data as Mision) : x)));
  }

  async function borrar(m: Mision) {
    if (!confirm(`¿Borrar la misión "${m.titulo}"?`)) return;
    const { error } = await supabase.from("misiones").delete().eq("id", m.id);
    if (!error) setMisiones((prev) => prev.filter((x) => x.id !== m.id));
  }

  function verEnMapa(m: Mision) {
    setEnfocar(m);
    setPestana("mapa");
  }

  const lista = pestana === "recibidas" ? recibidas : enviadas;
  const visibles = lista.filter((m) => verCumplidas || m.estado === "pendiente");
  const pendientesRecibidas = recibidas.filter((m) => m.estado === "pendiente").length;

  return (
    <div className="flex h-dvh flex-col">
      {/* Encabezado */}
      <header className="flex items-center justify-between border-b border-borde px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[0.2em] texto-neon-rosa">MISIONES</h1>
          <p className="text-[11px] uppercase tracking-widest text-white/40">
            Agente {nombreDe(miId)}
          </p>
        </div>
        <button
          onClick={() => supabase.auth.signOut()}
          className="rounded-md border border-borde px-3 py-1.5 text-xs uppercase tracking-widest text-white/50 hover:text-white"
        >
          Salir
        </button>
      </header>

      {/* Contenido */}
      <main className="relative flex-1 overflow-hidden">
        {pestana === "mapa" ? (
          <MapaMisiones
            misiones={activasConUbicacion}
            miId={miId}
            nombreDe={nombreDe}
            enfocar={enfocar}
            onCumplir={cambiarEstado}
          />
        ) : (
          <div className="h-full overflow-y-auto px-4 pb-28 pt-4">
            <label className="mb-3 flex items-center gap-2 text-xs uppercase tracking-widest text-white/50">
              <input
                type="checkbox"
                checked={verCumplidas}
                onChange={(e) => setVerCumplidas(e.target.checked)}
                className="accent-[#3dff8b]"
              />
              Mostrar cumplidas
            </label>
            {visibles.length === 0 ? (
              <p className="mt-16 text-center font-display text-lg tracking-widest text-white/30">
                {pestana === "recibidas" ? "SIN MISIONES ASIGNADAS" : "NO ENVIASTE MISIONES"}
              </p>
            ) : (
              <ul className="space-y-3">
                {visibles.map((m) => (
                  <TarjetaMision
                    key={m.id}
                    mision={m}
                    esRecibida={m.para_usuario === miId}
                    otroNombre={nombreDe(m.para_usuario === miId ? m.de_usuario : m.para_usuario)}
                    onCambiarEstado={() => cambiarEstado(m)}
                    onBorrar={m.de_usuario === miId ? () => borrar(m) : undefined}
                    onVerMapa={m.tipo === "ubicacion" ? () => verEnMapa(m) : undefined}
                  />
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Botón nueva misión */}
        <button
          onClick={() => setModalAbierto(true)}
          aria-label="Nueva misión"
          className="absolute bottom-5 right-5 z-[500] grid h-14 w-14 place-items-center rounded-full border-2 border-neon-rosa bg-noche text-3xl text-neon-rosa glow-rosa transition active:scale-90"
        >
          +
        </button>
      </main>

      {/* Navegación inferior */}
      <nav className="grid grid-cols-3 border-t border-borde bg-panel pb-[env(safe-area-inset-bottom)]">
        <BotonNav activo={pestana === "recibidas"} onClick={() => setPestana("recibidas")} icono="📥" badge={pendientesRecibidas}>
          Recibidas
        </BotonNav>
        <BotonNav activo={pestana === "enviadas"} onClick={() => setPestana("enviadas")} icono="📤">
          Enviadas
        </BotonNav>
        <BotonNav
          activo={pestana === "mapa"}
          onClick={() => {
            setEnfocar(null);
            setPestana("mapa");
          }}
          icono="🗺️"
          badge={activasConUbicacion.length}
        >
          Mapa
        </BotonNav>
      </nav>

      {modalAbierto && (
        <NuevaMisionModal
          perfiles={perfiles}
          miId={miId}
          onCerrar={() => setModalAbierto(false)}
          onCrear={crear}
        />
      )}

      {aviso && (
        <AvisoMision
          mision={aviso}
          deNombre={nombreDe(aviso.de_usuario)}
          onVer={() => {
            setPestana(aviso.tipo === "ubicacion" ? "mapa" : "recibidas");
            if (aviso.tipo === "ubicacion") setEnfocar(aviso);
            setAviso(null);
          }}
          onCerrar={() => setAviso(null)}
        />
      )}
    </div>
  );
}

function BotonNav({
  activo,
  onClick,
  icono,
  badge,
  children,
}: {
  activo: boolean;
  onClick: () => void;
  icono: string;
  badge?: number;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative flex flex-col items-center gap-0.5 py-2.5 font-display text-xs font-semibold uppercase tracking-widest transition ${
        activo ? "texto-neon-cian" : "text-white/40"
      }`}
    >
      <span className="text-xl">{icono}</span>
      {children}
      {!!badge && (
        <span className="absolute right-[calc(50%-26px)] top-1.5 min-w-5 rounded-full bg-neon-rosa px-1.5 text-[10px] font-bold leading-5 text-noche">
          {badge}
        </span>
      )}
    </button>
  );
}

// Sonido corto + vibración + notificación del sistema (si la pestaña no está visible)
function avisarMisionEntrante(m: Mision, perfiles: Perfil[]) {
  try {
    const ctx = new AudioContext();
    [660, 880, 1320].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.08, ctx.currentTime + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.12 + 0.11);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.12);
      osc.stop(ctx.currentTime + i * 0.12 + 0.12);
    });
  } catch {}
  navigator.vibrate?.([120, 60, 120]);
  if (
    typeof Notification !== "undefined" &&
    Notification.permission === "granted" &&
    document.visibilityState !== "visible"
  ) {
    const de = perfiles.find((p) => p.id === m.de_usuario)?.nombre ?? "Alguien";
    new Notification(`🎯 Nueva misión de ${de}`, { body: m.titulo });
  }
}

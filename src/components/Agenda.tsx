"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import type { EstadoMision, Mision, NuevaMision, Perfil } from "@/lib/types";
import { estaActiva, useAhora } from "@/lib/tiempo";
import {
  sonidoAceptar,
  sonidoAviso,
  sonidoClick,
  sonidoCrear,
  sonidoFallida,
  sonidoMisionSuperada,
  sonidoNuevaMision,
  sonidoRechazar,
} from "@/lib/sonidos";
import TarjetaMision from "./TarjetaMision";
import NuevaMisionModal from "./NuevaMisionModal";
import AvisoMision, { type Aviso } from "./AvisoMision";
import MisionSuperada from "./MisionSuperada";
import Gastos from "./Gastos";
import { IconoCelular, IconoDolar, IconoPalmera, IconoRadar, IconoRevolver } from "./Iconos";
import Viaje from "./Viaje";

const MapaMisiones = dynamic(() => import("./MapaMisiones"), {
  ssr: false,
  loading: () => <div className="h-full animate-pulse bg-panel" />,
});

type Pestana = "recibidas" | "enviadas" | "mapa" | "dashboard" | "viaje";

const porFecha = (a: Mision, b: Mision) =>
  new Date(b.created_at).getTime() - new Date(a.created_at).getTime();

export default function Agenda({ session }: { session: Session }) {
  const miId = session.user.id;
  const ahora = useAhora(1000);
  const [perfiles, setPerfiles] = useState<Perfil[]>([]);
  const [misiones, setMisiones] = useState<Mision[]>([]);
  const [pestana, setPestana] = useState<Pestana>("recibidas");
  const [verHistorial, setVerHistorial] = useState(false);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [pantallaFinal, setPantallaFinal] = useState<{ mision: Mision; tipo: "superada" | "fallida" } | null>(null);
  const [enfocar, setEnfocar] = useState<Mision | null>(null);

  const perfilesRef = useRef<Perfil[]>([]);
  perfilesRef.current = perfiles;
  const misionesRef = useRef<Mision[]>([]);
  misionesRef.current = misiones;
  // Misiones que cambié yo desde este dispositivo (para no avisarme de mis propios cambios)
  const misCambios = useRef<Set<string>>(new Set());

  const nombreDe = useCallback(
    (id: string) => perfiles.find((p) => p.id === id)?.nombre ?? "???",
    [perfiles]
  );

  // Carga inicial
  useEffect(() => {
    supabase
      .from("perfiles")
      .select("id, nombre, es_admin")
      .then(({ data }) => setPerfiles(data ?? []));
    supabase
      .from("misiones")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data }) => setMisiones((data as Mision[]) ?? []));
  }, []);

  useEffect(() => {
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  // Realtime: RLS hace que solo lleguen las misiones propias
  useEffect(() => {
    const canal = supabase
      .channel("misiones-cambios")
      .on("postgres_changes", { event: "*", schema: "public", table: "misiones" }, (payload) => {
        const nombre = (id: string) =>
          perfilesRef.current.find((p) => p.id === id)?.nombre ?? "Alguien";

        if (payload.eventType === "INSERT") {
          const nueva = payload.new as Mision;
          setMisiones((prev) => (prev.some((m) => m.id === nueva.id) ? prev : [nueva, ...prev]));
          if (nueva.para_usuario === miId && nueva.de_usuario !== miId) {
            sonidoNuevaMision();
            navigator.vibrate?.([120, 60, 120]);
            notificar(`🎯 Nueva misión de ${nombre(nueva.de_usuario)}`, nueva.titulo);
            setAviso({ tipo: "nueva", mision: nueva, quien: nombre(nueva.de_usuario) });
          }
        } else if (payload.eventType === "UPDATE") {
          const act = payload.new as Mision;
          const antes = misionesRef.current.find((m) => m.id === act.id);
          setMisiones((prev) => prev.map((m) => (m.id === act.id ? act : m)));
          const cambioPropio = misCambios.current.delete(act.id);
          const cambioEstado = !!antes && antes.estado !== act.estado;

          // Se acabó el tiempo (lo pasó a "fallida" el reloj de Supabase): avisar a los dos
          const agotada =
            act.estado === "fallida" && !!act.vence_at && new Date(act.vence_at).getTime() <= Date.now() + 5000;
          if (cambioEstado && !cambioPropio && agotada) {
            sonidoFallida();
            notificar("⏱ Tiempo agotado", act.titulo);
            setAviso({ tipo: "agotada", mision: act, quien: nombre(act.para_usuario) });
            return;
          }

          // Avisos para quien MANDÓ la misión cuando la otra persona responde
          if (cambioEstado && !cambioPropio && act.de_usuario === miId && act.para_usuario !== miId) {
            const quien = nombre(act.para_usuario);
            if (act.estado !== "pendiente") {
              ({ cumplida: sonidoAviso, aceptada: sonidoAceptar, rechazada: sonidoRechazar, fallida: sonidoFallida })[
                act.estado
              ]();
              const textos = { cumplida: "cumplió", aceptada: "aceptó", rechazada: "rechazó", fallida: "falló" } as const;
              notificar(`${quien} ${textos[act.estado]} tu misión`, act.titulo);
              setAviso({ tipo: act.estado, mision: act, quien });
            }
          }
        } else if (payload.eventType === "DELETE") {
          const id = (payload.old as Partial<Mision>).id;
          setMisiones((prev) => prev.filter((m) => m.id !== id));
        }
      })
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, [miId]);

  const recibidas = useMemo(
    () => misiones.filter((m) => m.para_usuario === miId).sort(porFecha),
    [misiones, miId]
  );
  const enviadas = useMemo(
    () => misiones.filter((m) => m.de_usuario === miId).sort(porFecha),
    [misiones, miId]
  );
  // En el mapa: solo activas (las cumplidas, rechazadas y fallidas desaparecen)
  const activasConUbicacion = misiones.filter(
    (m) => m.tipo === "ubicacion" && m.lat != null && m.lng != null && estaActiva(m, ahora)
  );

  async function crear(nueva: NuevaMision) {
    const { data, error } = await supabase
      .from("misiones")
      .insert({ ...nueva, de_usuario: miId })
      .select()
      .single();
    if (error) throw error;
    sonidoCrear();
    setMisiones((prev) => (prev.some((m) => m.id === data.id) ? prev : [data as Mision, ...prev]));
    setPestana("enviadas");
  }

  async function cambiarEstado(m: Mision, estado: EstadoMision) {
    misCambios.current.add(m.id);
    const { data, error } = await supabase
      .from("misiones")
      .update({ estado })
      .eq("id", m.id)
      .select()
      .single();
    if (!error && data) setMisiones((prev) => prev.map((x) => (x.id === m.id ? (data as Mision) : x)));
    return !error;
  }

  async function cumplir(m: Mision) {
    sonidoMisionSuperada(); // se dispara con el click, antes de esperar a la base
    setPantallaFinal({ mision: m, tipo: "superada" });
    const ok = await cambiarEstado(m, "cumplida");
    if (!ok) setPantallaFinal(null);
  }

  async function fallar(m: Mision) {
    if (!confirm(`¿Marcar "${m.titulo}" como misión fallida?`)) return;
    sonidoFallida();
    setPantallaFinal({ mision: m, tipo: "fallida" });
    const ok = await cambiarEstado(m, "fallida");
    if (!ok) setPantallaFinal(null);
  }

  function irA(p: Pestana) {
    if (p !== pestana) sonidoClick();
    setPestana(p);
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
  const visibles = verHistorial ? lista : lista.filter((m) => estaActiva(m, ahora));
  const activasRecibidas = recibidas.filter((m) => estaActiva(m, ahora)).length;
  const porResponder = recibidas.filter((m) => m.estado === "pendiente" && estaActiva(m, ahora)).length;

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center justify-between border-b border-borde px-4 pt-[max(env(safe-area-inset-top),0.75rem)] pb-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[0.2em] texto-neon-rosa">MISIONES</h1>
          <p className="text-xs uppercase tracking-widest text-white/40">Agente {nombreDe(miId)}</p>
        </div>
        <button
          onClick={() => supabase.auth.signOut()}
          className="rounded-md border border-borde px-3 py-1.5 text-xs uppercase tracking-widest text-white/50 hover:text-white"
        >
          Salir
        </button>
      </header>

      <main className="relative flex-1 overflow-hidden">
        {pestana === "mapa" ? (
          <MapaMisiones
            misiones={activasConUbicacion}
            miId={miId}
            nombreDe={nombreDe}
            enfocar={enfocar}
            onCumplir={cumplir}
          />
        ) : pestana === "viaje" ? (
          <Viaje miId={miId} esAdmin={!!perfiles.find((p) => p.id === miId)?.es_admin} />
        ) : pestana === "dashboard" ? (
          <Gastos
            miId={miId}
            esAdmin={!!perfiles.find((p) => p.id === miId)?.es_admin}
            perfiles={perfiles}
            misiones={misiones}
            ahora={ahora}
          />
        ) : (
          <div className="h-full overflow-y-auto px-4 pb-28 pt-4">
            <label className="mb-3 flex items-center gap-2 text-xs uppercase tracking-widest text-white/50">
              <input
                type="checkbox"
                checked={verHistorial}
                onChange={(e) => setVerHistorial(e.target.checked)}
                className="accent-[#3dff8b]"
              />
              Ver historial (cumplidas, rechazadas, fallidas)
            </label>
            {visibles.length === 0 ? (
              <p className="mt-16 text-center font-display text-lg tracking-widest text-white/30">
                {pestana === "recibidas" ? "SIN MISIONES ASIGNADAS" : "NO HAY MISIONES ENVIADAS"}
              </p>
            ) : (
              <ul className="space-y-3">
                {visibles.map((m) => (
                  <TarjetaMision
                    key={m.id}
                    mision={m}
                    ahora={ahora}
                    esRecibida={m.para_usuario === miId}
                    otroNombre={nombreDe(m.para_usuario === miId ? m.de_usuario : m.para_usuario)}
                    onAceptar={() => {
                      sonidoAceptar();
                      cambiarEstado(m, "aceptada");
                    }}
                    onRechazar={() => {
                      sonidoRechazar();
                      cambiarEstado(m, "rechazada");
                    }}
                    onCumplir={() => cumplir(m)}
                    onFallar={() => fallar(m)}
                    onDeshacer={() => {
                      sonidoClick();
                      cambiarEstado(m, "aceptada");
                    }}
                    onBorrar={m.de_usuario === miId ? () => borrar(m) : undefined}
                    onVerMapa={m.tipo === "ubicacion" ? () => verEnMapa(m) : undefined}
                  />
                ))}
              </ul>
            )}
          </div>
        )}

        {pestana !== "dashboard" && pestana !== "viaje" && (
          <button
            onClick={() => {
              sonidoClick();
              setModalAbierto(true);
            }}
            aria-label="Nueva misión"
            className="absolute bottom-5 right-5 z-[500] grid h-14 w-14 place-items-center rounded-full border-2 border-neon-rosa bg-noche text-3xl text-neon-rosa glow-rosa transition active:scale-90"
          >
            +
          </button>
        )}
      </main>

      <nav className="grid grid-cols-5 border-t border-borde bg-panel pb-[env(safe-area-inset-bottom)]">
        <BotonNav
          activo={pestana === "recibidas"}
          onClick={() => irA("recibidas")}
          icono={<IconoRevolver className="h-7 w-7" />}
          badge={activasRecibidas}
          alerta={porResponder > 0}
        >
          Recibidas
        </BotonNav>
        <BotonNav activo={pestana === "enviadas"} onClick={() => irA("enviadas")} icono={<IconoCelular className="h-7 w-7" />}>
          Enviadas
        </BotonNav>
        <BotonNav
          activo={pestana === "mapa"}
          onClick={() => {
            setEnfocar(null);
            irA("mapa");
          }}
          icono={<IconoRadar className="h-7 w-7" />}
          badge={activasConUbicacion.length}
        >
          Mapa
        </BotonNav>
        <BotonNav
          activo={pestana === "viaje"}
          onClick={() => irA("viaje")}
          icono={<IconoPalmera className="h-7 w-7" />}
          color="ambar"
        >
          Viaje
        </BotonNav>
        <BotonNav
          activo={pestana === "dashboard"}
          onClick={() => irA("dashboard")}
          icono={<IconoDolar className="h-7 w-7" />}
          color="verde"
        >
          Gastos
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
          aviso={aviso}
          onVer={() => {
            const m = aviso.mision;
            if (aviso.tipo === "nueva" && m.tipo === "ubicacion") verEnMapa(m);
            else setPestana(aviso.tipo === "nueva" ? "recibidas" : "enviadas");
            if (aviso.tipo === "agotada") setPestana(aviso.mision.para_usuario === miId ? "recibidas" : "enviadas");
            if (aviso.tipo !== "nueva") setVerHistorial(true);
            setAviso(null);
          }}
          onCerrar={() => setAviso(null)}
        />
      )}

      {pantallaFinal && (
        <MisionSuperada
          mision={pantallaFinal.mision}
          tipo={pantallaFinal.tipo}
          onCerrar={() => setPantallaFinal(null)}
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
  alerta,
  color = "cian",
  children,
}: {
  activo: boolean;
  onClick: () => void;
  icono: React.ReactNode;
  badge?: number;
  alerta?: boolean;
  color?: "cian" | "ambar" | "verde";
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative flex flex-col items-center gap-0.5 py-2.5 font-display text-[0.65rem] font-semibold uppercase tracking-wider transition ${
        activo ? { cian: "texto-neon-cian", ambar: "texto-neon-ambar", verde: "texto-neon-verde" }[color] : "text-white/40"
      }`}
    >
      <span className={activo ? { cian: "icono-activo", ambar: "icono-activo-ambar", verde: "icono-activo-verde" }[color] : ""}>{icono}</span>
      {children}
      {!!badge && (
        <span
          className={`absolute right-[calc(50%-26px)] top-1.5 min-w-5 rounded-full bg-neon-rosa px-1.5 text-[0.7rem] font-bold leading-5 text-noche ${
            alerta ? "animate-pulse" : ""
          }`}
        >
          {badge}
        </span>
      )}
    </button>
  );
}

function notificar(titulo: string, cuerpo: string) {
  if (
    typeof Notification !== "undefined" &&
    Notification.permission === "granted" &&
    document.visibilityState !== "visible"
  ) {
    new Notification(titulo, { body: cuerpo });
  }
}

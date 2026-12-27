"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { supabase } from "@/lib/supabase";
import type { Recuerdo } from "@/lib/types";
import { VIAJE, diasDelViaje, fechaLarga, hoyLocal, numeroDia, totalDias } from "@/lib/viaje";
import { sonidoAviso, sonidoClick, sonidoCrear } from "@/lib/sonidos";
import RecuerdoModal from "./RecuerdoModal";
import RecuerdoDetalle from "./RecuerdoDetalle";

const MapaRecuerdos = dynamic(() => import("./MapaRecuerdos"), {
  ssr: false,
  loading: () => <div className="h-full animate-pulse bg-panel" />,
});

const cronologico = (a: Recuerdo, b: Recuerdo) =>
  a.fecha === b.fecha ? a.created_at.localeCompare(b.created_at) : a.fecha.localeCompare(b.fecha);

export default function Viaje({ miId, esAdmin }: { miId: string; esAdmin: boolean }) {
  const [recuerdos, setRecuerdos] = useState<Recuerdo[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [vista, setVista] = useState<"mapa" | "diario">("mapa");
  const [dia, setDia] = useState<string | null>(null); // null = todo el viaje
  const [seleccionado, setSeleccionado] = useState<Recuerdo | null>(null);
  const [modal, setModal] = useState<{ editar: Recuerdo | null } | null>(null);
  const [aviso, setAviso] = useState<Recuerdo | null>(null);
  const urlsRef = useRef(urls);
  urlsRef.current = urls;

  // Carga inicial
  useEffect(() => {
    supabase
      .from("recuerdos")
      .select("*")
      .then(({ data }) => setRecuerdos(((data as Recuerdo[]) ?? []).sort(cronologico)));
  }, []);

  // Tiempo real: cuando se agrega/edita/borra un recuerdo, aparece en el otro celular
  useEffect(() => {
    const canal = supabase
      .channel("recuerdos-cambios")
      .on("postgres_changes", { event: "*", schema: "public", table: "recuerdos" }, (p) => {
        if (p.eventType === "INSERT") {
          const r = p.new as Recuerdo;
          setRecuerdos((prev) => (prev.some((x) => x.id === r.id) ? prev : [...prev, r].sort(cronologico)));
          if (r.autor !== miId) {
            sonidoAviso();
            setAviso(r);
          }
        } else if (p.eventType === "UPDATE") {
          const r = p.new as Recuerdo;
          setRecuerdos((prev) => prev.map((x) => (x.id === r.id ? r : x)).sort(cronologico));
        } else if (p.eventType === "DELETE") {
          const id = (p.old as Partial<Recuerdo>).id;
          setRecuerdos((prev) => prev.filter((x) => x.id !== id));
        }
      })
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, [miId]);

  // Links temporales para ver las fotos (el bucket es privado)
  useEffect(() => {
    const faltan = recuerdos.flatMap((r) => r.fotos).filter((f) => !urlsRef.current[f]);
    if (faltan.length === 0) return;
    supabase.storage
      .from("recuerdos")
      .createSignedUrls(faltan, 60 * 60 * 12)
      .then(({ data }) => {
        if (!data) return;
        setUrls((prev) => {
          const nuevo = { ...prev };
          data.forEach((d) => {
            if (d.path && d.signedUrl) nuevo[d.path] = d.signedUrl;
          });
          return nuevo;
        });
      });
  }, [recuerdos]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 7000);
    return () => clearTimeout(t);
  }, [aviso]);

  const visibles = useMemo(() => (dia ? recuerdos.filter((r) => r.fecha === dia) : recuerdos), [recuerdos, dia]);
  const conRecuerdos = useMemo(() => new Set(recuerdos.map((r) => r.fecha)), [recuerdos]);
  const hoy = hoyLocal();
  const diaHoy = numeroDia(hoy);
  const enViaje = diaHoy >= 1 && diaHoy <= totalDias();

  async function borrar(r: Recuerdo) {
    if (!confirm(`¿Borrar el recuerdo "${r.titulo}"? Se borran también sus fotos.`)) return;
    const { error } = await supabase.from("recuerdos").delete().eq("id", r.id);
    if (error) return alert(error.message);
    if (r.fotos.length) await supabase.storage.from("recuerdos").remove(r.fotos);
    setRecuerdos((prev) => prev.filter((x) => x.id !== r.id));
    setSeleccionado(null);
  }

  function elegirDia(f: string | null) {
    sonidoClick();
    setDia(f);
    setSeleccionado(null);
  }

  return (
    <div className="flex h-full flex-col">
      {/* Encabezado del viaje */}
      <div className="flex items-center justify-between gap-3 border-b border-borde bg-panel/80 px-4 py-2">
        <div>
          <p className="font-display text-xl font-bold tracking-[0.2em] text-neon-ambar texto-neon-ambar">🌴 {VIAJE.nombre}</p>
          <p className="text-xs uppercase tracking-widest text-white/50">
            {enViaje
              ? `Día ${diaHoy} de ${totalDias()}`
              : diaHoy < 1
                ? `Faltan ${1 - diaHoy} días`
                : "Viaje terminado"}{" "}
            · {recuerdos.length} {recuerdos.length === 1 ? "recuerdo" : "recuerdos"}
          </p>
        </div>
        <div className="flex rounded-lg border border-borde p-0.5 font-display text-xs font-bold tracking-widest">
          {(["mapa", "diario"] as const).map((v) => (
            <button
              key={v}
              onClick={() => {
                sonidoClick();
                setVista(v);
              }}
              className={`rounded-md px-3 py-1.5 ${vista === v ? "bg-neon-ambar/15 text-neon-ambar" : "text-white/40"}`}
            >
              {v === "mapa" ? "MAPA" : "DIARIO"}
            </button>
          ))}
        </div>
      </div>

      {/* Tira de días */}
      <div className="flex gap-1.5 overflow-x-auto border-b border-borde px-3 py-2">
        <ChipDia activo={dia === null} onClick={() => elegirDia(null)}>
          TODO
        </ChipDia>
        {diasDelViaje().map((d) => (
          <ChipDia
            key={d.fecha}
            activo={dia === d.fecha}
            marcado={conRecuerdos.has(d.fecha)}
            futuro={d.fecha > hoy}
            hoy={d.fecha === hoy}
            onClick={() => elegirDia(d.fecha)}
          >
            D{d.numero}
          </ChipDia>
        ))}
      </div>

      <div className="relative flex-1 overflow-hidden">
        {vista === "mapa" ? (
          <>
            <MapaRecuerdos recuerdos={visibles} seleccionado={seleccionado} onSeleccionar={setSeleccionado} />
            {visibles.length === 0 && (
              <div className="pointer-events-none absolute inset-x-6 top-6 z-[500] rounded-xl border border-borde bg-noche/85 p-4 text-center">
                <p className="font-display tracking-widest text-white/60">
                  {dia ? `SIN RECUERDOS EL DÍA ${numeroDia(dia)}` : "TODAVÍA NO HAY RECUERDOS"}
                </p>
                {esAdmin && <p className="mt-1 text-xs text-white/40">Tocá + para agregar el primero</p>}
              </div>
            )}
          </>
        ) : (
          <Diario recuerdos={visibles} urls={urls} onAbrir={setSeleccionado} />
        )}

        {esAdmin && (
          <button
            onClick={() => {
              sonidoClick();
              setModal({ editar: null });
            }}
            aria-label="Nuevo recuerdo"
            className="absolute bottom-5 right-5 z-[500] grid h-14 w-14 place-items-center rounded-full border-2 border-neon-ambar bg-noche text-3xl text-neon-ambar glow-ambar transition active:scale-90"
          >
            +
          </button>
        )}
      </div>

      {seleccionado && (
        <RecuerdoDetalle
          recuerdo={seleccionado}
          urls={urls}
          esAdmin={esAdmin}
          onCerrar={() => setSeleccionado(null)}
          onEditar={() => {
            setModal({ editar: seleccionado });
            setSeleccionado(null);
          }}
          onBorrar={() => borrar(seleccionado)}
        />
      )}

      {modal && (
        <RecuerdoModal
          miId={miId}
          editar={modal.editar}
          urls={urls}
          onCerrar={() => setModal(null)}
          onGuardado={(r) => {
            sonidoCrear();
            setRecuerdos((prev) => [...prev.filter((x) => x.id !== r.id), r].sort(cronologico));
            setDia(null);
          }}
        />
      )}

      {aviso && (
        <button
          onClick={() => {
            setSeleccionado(aviso);
            setAviso(null);
          }}
          className="aviso-entrar fixed inset-x-3 top-[max(env(safe-area-inset-top),0.75rem)] z-[1000] rounded-xl border-2 border-neon-ambar bg-noche/95 p-4 text-left glow-ambar backdrop-blur sm:left-auto sm:w-96"
        >
          <p className="font-display text-xs font-bold tracking-[0.3em] text-neon-ambar">📸 NUEVO RECUERDO</p>
          <p className="mt-1 truncate font-display text-xl font-bold">
            {aviso.emoji} {aviso.titulo}
          </p>
          <p className="text-xs uppercase tracking-widest text-white/50">Tocá para verlo</p>
        </button>
      )}
    </div>
  );
}

function ChipDia({
  activo,
  marcado,
  futuro,
  hoy,
  onClick,
  children,
}: {
  activo: boolean;
  marcado?: boolean;
  futuro?: boolean;
  hoy?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`relative shrink-0 rounded-md border px-2.5 py-1 font-display text-sm font-bold tracking-wider ${
        activo
          ? "border-neon-ambar bg-neon-ambar/15 text-neon-ambar"
          : hoy
            ? "border-neon-cian/60 text-neon-cian"
            : marcado
              ? "border-borde text-white/80"
              : futuro
                ? "border-borde/50 text-white/20"
                : "border-borde text-white/40"
      }`}
    >
      {children}
      {marcado && <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-neon-rosa" />}
    </button>
  );
}

function Diario({
  recuerdos,
  urls,
  onAbrir,
}: {
  recuerdos: Recuerdo[];
  urls: Record<string, string>;
  onAbrir: (r: Recuerdo) => void;
}) {
  // Agrupar por día, del más reciente al más viejo
  const porDia = new Map<string, Recuerdo[]>();
  recuerdos.forEach((r) => porDia.set(r.fecha, [...(porDia.get(r.fecha) ?? []), r]));
  const dias = [...porDia.keys()].sort().reverse();

  if (dias.length === 0) {
    return (
      <p className="mt-16 text-center font-display text-lg tracking-widest text-white/30">EL DIARIO ESTÁ VACÍO</p>
    );
  }

  return (
    <div className="h-full overflow-y-auto px-4 pb-28 pt-4">
      {dias.map((f) => (
        <section key={f} className="mb-6">
          <h3 className="mb-2 font-display text-sm font-bold tracking-[0.3em] text-neon-ambar">
            DÍA {numeroDia(f)} · {fechaLarga(f).toUpperCase()}
          </h3>
          <ul className="space-y-3">
            {porDia.get(f)!.map((r) => (
              <li key={r.id}>
                <button
                  onClick={() => onAbrir(r)}
                  className="flex w-full gap-3 overflow-hidden rounded-xl border border-borde border-l-4 border-l-neon-ambar bg-panel/90 text-left"
                >
                  {r.fotos[0] && (
                    <div className="h-24 w-24 shrink-0 bg-noche">
                      {urls[r.fotos[0]] && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={urls[r.fotos[0]]} alt="" className="h-full w-full object-cover" />
                      )}
                    </div>
                  )}
                  <div className="min-w-0 flex-1 py-2.5 pr-3">
                    <p className="truncate font-display text-lg font-bold tracking-wide">
                      {r.emoji} {r.titulo}
                    </p>
                    {r.puntaje && <p className="text-sm text-neon-ambar">{"★".repeat(r.puntaje)}</p>}
                    {r.texto && <p className="line-clamp-2 text-sm text-white/60">{r.texto}</p>}
                    {r.fotos.length > 1 && (
                      <p className="mt-0.5 text-xs uppercase tracking-widest text-white/30">📸 {r.fotos.length} fotos</p>
                    )}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

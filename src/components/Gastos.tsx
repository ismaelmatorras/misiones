"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Gasto, Mision, Perfil } from "@/lib/types";
import { categoria, dinero, resumir } from "@/lib/gastos";
import { fechaLarga } from "@/lib/viaje";
import { sonidoAviso, sonidoCaja, sonidoClick } from "@/lib/sonidos";
import GastoModal from "./GastoModal";
import Dashboard from "./Dashboard";

const ordenar = (a: Gasto, b: Gasto) =>
  a.fecha === b.fecha ? b.created_at.localeCompare(a.created_at) : b.fecha.localeCompare(a.fecha);

export default function Gastos({
  miId,
  esAdmin,
  perfiles,
  misiones,
  ahora,
}: {
  miId: string;
  esAdmin: boolean;
  perfiles: Perfil[];
  misiones: Mision[];
  ahora: number;
}) {
  const [gastos, setGastos] = useState<Gasto[]>([]);
  const [modal, setModal] = useState<{ editar: Gasto | null; pago?: { de: string; monto: number } } | null>(null);
  const [verStats, setVerStats] = useState(false);

  // Las dos personas del viaje: el admin primero
  const personas = useMemo(() => {
    const orden = [...perfiles].sort((x, y) => Number(!!y.es_admin) - Number(!!x.es_admin));
    return orden.length >= 2 ? ([orden[0], orden[1]] as [Perfil, Perfil]) : null;
  }, [perfiles]);

  useEffect(() => {
    supabase
      .from("gastos")
      .select("*")
      .then(({ data }) => setGastos(((data as Gasto[]) ?? []).sort(ordenar)));
    const canal = supabase
      .channel("gastos-cambios")
      .on("postgres_changes", { event: "*", schema: "public", table: "gastos" }, (p) => {
        if (p.eventType === "INSERT") {
          const g = p.new as Gasto;
          setGastos((prev) => (prev.some((x) => x.id === g.id) ? prev : [g, ...prev].sort(ordenar)));
          if (g.autor !== miId) sonidoAviso();
        } else if (p.eventType === "UPDATE") {
          const g = p.new as Gasto;
          setGastos((prev) => prev.map((x) => (x.id === g.id ? g : x)).sort(ordenar));
        } else if (p.eventType === "DELETE") {
          const id = (p.old as Partial<Gasto>).id;
          setGastos((prev) => prev.filter((x) => x.id !== id));
        }
      })
      .subscribe();
    return () => {
      supabase.removeChannel(canal);
    };
  }, [miId]);

  async function borrar(g: Gasto) {
    if (!confirm(`¿Borrar "${g.descripcion}"?`)) return;
    const { error } = await supabase.from("gastos").delete().eq("id", g.id);
    if (error) return alert(error.message);
    setGastos((prev) => prev.filter((x) => x.id !== g.id));
    setModal(null);
  }

  if (!personas) {
    return <p className="mt-16 text-center font-display tracking-widest text-white/30">CARGANDO…</p>;
  }

  const r = resumir(gastos, personas[0], personas[1]);
  const parejos = Math.abs(r.saldo) < 0.01;
  // saldo > 0: b le debe a a
  const deudor = r.saldo > 0 ? r.b : r.a;
  const acreedor = r.saldo > 0 ? r.a : r.b;
  const maxCat = Math.max(1, ...r.porCategoria.map((c) => c.usd));

  // Agrupar lista por día
  const porDia = new Map<string, Gasto[]>();
  gastos.forEach((g) => porDia.set(g.fecha, [...(porDia.get(g.fecha) ?? []), g]));

  return (
    <div className="h-full overflow-y-auto px-4 pb-28 pt-4">
      {/* Balance estilo HUD */}
      <section className="rounded-2xl border-2 border-neon-verde/60 bg-noche/80 p-4 text-center glow-verde">
        <p className="font-display text-xs font-bold tracking-[0.35em] text-white/50">BALANCE DEL VIAJE</p>
        {parejos ? (
          <p className="hud-dinero mt-1 font-display text-4xl font-bold tracking-wider">PAREJOS ✔</p>
        ) : (
          <>
            <p className="mt-1 font-display text-lg font-bold tracking-widest text-white/80">
              {deudor.nombre.toUpperCase()} → {acreedor.nombre.toUpperCase()}
            </p>
            <p className="hud-dinero whitespace-nowrap font-display text-4xl font-bold tracking-wide">{dinero(Math.abs(r.saldo))}</p>
            {esAdmin && (
              <button
                onClick={() => {
                  sonidoClick();
                  setModal({ editar: null, pago: { de: deudor.id, monto: Math.abs(r.saldo) } });
                }}
                className="mt-3 rounded-lg border border-neon-verde px-4 py-1.5 font-display text-sm font-bold tracking-widest text-neon-verde"
              >
                🤝 SALDAR
              </button>
            )}
          </>
        )}
      </section>

      {/* Totales */}
      <div className="mt-3 grid grid-cols-2 gap-2 text-center">
        <div className="col-span-2">
          <Dato titulo="Total del viaje" valor={dinero(r.total)} />
        </div>
        {personas.map((p) => (
          <Dato
            key={p.id}
            titulo={`Gastó ${p.nombre}`}
            valor={dinero(r.consumo[p.id] ?? 0)}
            sub={`pagó ${dinero(r.pagado[p.id] ?? 0)}`}
          />
        ))}
      </div>

      {/* Por categoría */}
      {r.porCategoria.length > 0 && (
        <section className="mt-4 rounded-xl border border-borde bg-panel/90 p-3">
          <p className="mb-2 font-display text-xs font-bold tracking-[0.3em] text-white/50">EN QUÉ SE FUE</p>
          <div className="space-y-1.5">
            {r.porCategoria.map((c) => {
              const info = categoria(c.id);
              return (
                <div key={c.id} className="flex items-center gap-2 text-sm">
                  <span className="w-6 text-center">{info.emoji}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/5">
                    <div className="h-full rounded-full bg-neon-verde" style={{ width: `${(c.usd / maxCat) * 100}%` }} />
                  </div>
                  <span className="w-24 text-right tabular-nums text-white/70">{dinero(c.usd)}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Lista */}
      <h3 className="mb-2 mt-5 font-display text-sm font-bold tracking-[0.3em] text-neon-verde">MOVIMIENTOS</h3>
      {gastos.length === 0 ? (
        <p className="py-8 text-center font-display tracking-widest text-white/30">
          TODAVÍA NO HAY GASTOS{esAdmin ? " · TOCÁ +" : ""}
        </p>
      ) : (
        [...porDia.entries()].map(([fecha, lista]) => (
          <section key={fecha} className="mb-4">
            <p className="mb-1.5 text-xs font-bold uppercase tracking-widest text-white/40">{fechaLarga(fecha)}</p>
            <ul className="space-y-2">
              {lista.map((g) => {
                const info = categoria(g.categoria);
                const pagador = personas.find((p) => p.id === g.pagador);
                const otro = personas.find((p) => p.id !== g.pagador);
                const reparto =
                  g.categoria === "pago"
                    ? `${pagador?.nombre} → ${otro?.nombre}`
                    : g.reparto === "mitad"
                      ? "50/50"
                      : g.reparto === "pagador"
                        ? `solo ${pagador?.nombre}`
                        : `para ${otro?.nombre}`;
                return (
                  <li key={g.id}>
                    <button
                      onClick={() => esAdmin && setModal({ editar: g })}
                      className="flex w-full items-center gap-3 rounded-xl border border-borde bg-panel/90 px-3 py-2.5 text-left"
                    >
                      <span className="text-2xl">{info.emoji}</span>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 font-semibold leading-tight">{g.descripcion}</p>
                        <p className="text-xs uppercase tracking-wider text-white/40">
                          Pagó {pagador?.nombre} · {reparto}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="whitespace-nowrap font-display text-base font-bold tabular-nums text-neon-verde">
                          {dinero(Number(g.monto_usd))}
                        </p>
                        {g.moneda !== "USD" && (
                          <p className="whitespace-nowrap text-xs tabular-nums text-white/40">{dinero(Number(g.monto), g.moneda)}</p>
                        )}
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}

      {/* Stats de misiones (plegadas) */}
      <button
        onClick={() => setVerStats((v) => !v)}
        className="mt-6 w-full rounded-lg border border-borde py-2 text-xs font-bold uppercase tracking-widest text-white/40"
      >
        {verStats ? "▲ Ocultar stats de misiones" : "▼ Ver stats de misiones"}
      </button>
      {verStats && (
        <div className="-mx-4">
          <Dashboard misiones={misiones} perfiles={perfiles} miId={miId} ahora={ahora} />
        </div>
      )}

      {esAdmin && (
        <button
          onClick={() => {
            sonidoClick();
            setModal({ editar: null });
          }}
          aria-label="Nuevo gasto"
          className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] right-5 z-[500] grid h-14 w-14 place-items-center rounded-full border-2 border-neon-verde bg-noche text-3xl text-neon-verde glow-verde transition active:scale-90"
        >
          +
        </button>
      )}

      {modal && (
        <GastoModal
          miId={miId}
          personas={personas}
          editar={modal.editar}
          pago={modal.pago}
          onCerrar={() => setModal(null)}
          onBorrar={borrar}
          onGuardado={(g) => {
            sonidoCaja();
            setGastos((prev) => [...prev.filter((x) => x.id !== g.id), g].sort(ordenar));
          }}
        />
      )}
    </div>
  );
}

function Dato({ titulo, valor, sub }: { titulo: string; valor: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-borde bg-panel/90 px-2 py-2">
      <p className="truncate text-[0.65rem] font-bold uppercase tracking-wider text-white/40">{titulo}</p>
      <p className="whitespace-nowrap font-display text-xl font-bold tabular-nums text-white">{valor}</p>
      {sub && <p className="whitespace-nowrap text-[0.65rem] uppercase tracking-wider text-white/35">{sub}</p>}
    </div>
  );
}

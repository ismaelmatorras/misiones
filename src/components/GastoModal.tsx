"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Gasto, Moneda, Perfil, Reparto } from "@/lib/types";
import { CATEGORIAS, MONEDAS, cotizacionesGuardadas, cotizacionesHoy, dinero, guardarCotizacion } from "@/lib/gastos";
import { hoyLocal } from "@/lib/viaje";

export default function GastoModal({
  miId,
  personas,
  editar,
  pago,
  onCerrar,
  onGuardado,
  onBorrar,
}: {
  miId: string;
  personas: [Perfil, Perfil];
  editar: Gasto | null;
  /** Para "saldar": prellena un pago de una persona a la otra */
  pago?: { de: string; monto: number } | null;
  onCerrar: () => void;
  onGuardado: (g: Gasto) => void;
  onBorrar?: (g: Gasto) => void;
}) {
  const esPago = editar ? editar.categoria === "pago" : !!pago;
  const [descripcion, setDescripcion] = useState(editar?.descripcion ?? (pago ? "Saldar cuentas" : ""));
  const [monto, setMonto] = useState(editar ? String(editar.monto) : pago ? pago.monto.toFixed(2) : "");
  const [moneda, setMoneda] = useState<Moneda>(editar?.moneda ?? "USD");
  const [cotizacion, setCotizacion] = useState(editar && editar.moneda !== "USD" ? String(editar.cotizacion) : "");
  const [pagador, setPagador] = useState(editar?.pagador ?? pago?.de ?? miId);
  const [reparto, setReparto] = useState<Reparto>(editar?.reparto ?? (pago ? "otro" : "mitad"));
  const [cat, setCat] = useState(editar?.categoria ?? (pago ? "pago" : "comida"));
  const [fecha, setFecha] = useState(editar?.fecha ?? hoyLocal());
  const [cargandoCot, setCargandoCot] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const otro = personas.find((p) => p.id !== pagador) ?? personas[1];
  const quien = personas.find((p) => p.id === pagador) ?? personas[0];

  // Completar la cotización al cambiar de moneda (si no se está editando una existente)
  useEffect(() => {
    if (moneda === "USD" || (editar && editar.moneda === moneda)) return;
    const guardada = cotizacionesGuardadas()[moneda];
    if (guardada) setCotizacion(String(guardada));
    else setCotizacion("");
    setCargandoCot(true);
    cotizacionesHoy()
      .then((c) => {
        if (c[moneda]) setCotizacion(String(c[moneda]));
      })
      .finally(() => setCargandoCot(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moneda]);

  const montoNum = Number(monto.replace(",", "."));
  const cotNum = moneda === "USD" ? 1 : Number(cotizacion.replace(",", "."));
  const usd = montoNum > 0 && cotNum > 0 ? montoNum / cotNum : null;

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!(montoNum > 0)) return setError("Poné un monto mayor a 0.");
    if (!(cotNum > 0)) return setError(`Falta la cotización: ¿cuántos ${moneda} es 1 dólar?`);
    setError(null);
    setGuardando(true);
    if (moneda !== "USD") guardarCotizacion(moneda, cotNum);
    const datos = {
      descripcion: descripcion.trim() || (esPago ? "Pago" : "Gasto"),
      categoria: cat,
      monto: montoNum,
      moneda,
      cotizacion: cotNum,
      pagador,
      reparto,
      fecha,
    };
    const consulta = editar
      ? supabase.from("gastos").update(datos).eq("id", editar.id)
      : supabase.from("gastos").insert({ ...datos, autor: miId });
    const { data, error: err } = await consulta.select().single();
    setGuardando(false);
    if (err) return setError(err.message);
    onGuardado(data as Gasto);
    onCerrar();
  }

  const campo = "w-full rounded-lg border border-borde bg-noche px-3 py-2.5 outline-none focus:border-neon-verde";
  const etiqueta = "mb-1 block text-xs uppercase tracking-widest text-white/50";
  const opcion = (activa: boolean) =>
    `rounded-lg border px-2 py-2 font-display text-sm font-bold tracking-wider transition ${
      activa ? "border-neon-verde bg-neon-verde/15 text-neon-verde" : "border-borde text-white/50"
    }`;

  return (
    <div className="fixed inset-0 z-[900] flex items-end bg-black/70 backdrop-blur-sm sm:items-center sm:justify-center">
      <form
        onSubmit={guardar}
        className="block max-h-[94dvh] w-full overflow-y-auto rounded-t-2xl border-t-2 border-neon-verde bg-panel p-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] sm:max-w-lg sm:rounded-2xl sm:border-2"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold tracking-[0.2em] text-neon-verde">
            {esPago ? "REGISTRAR PAGO" : editar ? "EDITAR GASTO" : "NUEVO GASTO"}
          </h2>
          <button type="button" onClick={onCerrar} className="text-2xl text-white/40" aria-label="Cerrar">
            ×
          </button>
        </div>

        {/* Monto y moneda */}
        <span className={etiqueta}>Monto</span>
        <div className="mb-2 flex gap-2">
          <input
            required
            inputMode="decimal"
            value={monto}
            onChange={(e) => setMonto(e.target.value)}
            placeholder="0"
            className={`${campo} font-display text-2xl font-bold`}
          />
        </div>
        <div className="mb-3 grid grid-cols-3 gap-2">
          {MONEDAS.map((m) => (
            <button key={m.id} type="button" onClick={() => setMoneda(m.id)} className={opcion(moneda === m.id)}>
              {m.simbolo}
            </button>
          ))}
        </div>

        {moneda !== "USD" && (
          <div className="mb-3 rounded-lg border border-borde p-3">
            <label className="flex items-center gap-2">
              <span className="shrink-0 text-sm text-white/60">1 US$ =</span>
              <input
                inputMode="decimal"
                value={cotizacion}
                onChange={(e) => setCotizacion(e.target.value)}
                placeholder={cargandoCot ? "buscando…" : "cotización"}
                className={`${campo} py-1.5`}
              />
              <span className="shrink-0 text-sm text-white/60">{moneda}</span>
            </label>
            <p className="mt-1 text-xs text-white/40">
              {moneda === "ARS" ? "Se completa con el dólar blue (venta)." : "Se completa con la cotización del día."} Podés
              cambiarla.
            </p>
          </div>
        )}
        {usd != null && moneda !== "USD" && (
          <p className="-mt-1 mb-3 text-right font-display text-lg font-bold text-neon-verde">≈ {dinero(usd)}</p>
        )}

        <label className="mb-3 block">
          <span className={etiqueta}>{esPago ? "Nota" : "En qué"}</span>
          <input
            required={!esPago}
            maxLength={120}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            placeholder="Ej: Cena en la playa"
            className={campo}
          />
        </label>

        {/* Quién pagó */}
        <span className={etiqueta}>{esPago ? "Quién le pasa la plata" : "Quién pagó"}</span>
        <div className="mb-3 grid grid-cols-2 gap-2">
          {personas.map((p) => (
            <button key={p.id} type="button" onClick={() => setPagador(p.id)} className={opcion(pagador === p.id)}>
              {p.nombre.toUpperCase()}
            </button>
          ))}
        </div>

        {/* Reparto */}
        {!esPago && (
          <>
            <span className={etiqueta}>Para quién era</span>
            <div className="mb-3 grid gap-2">
              <button type="button" onClick={() => setReparto("mitad")} className={opcion(reparto === "mitad")}>
                ⚖️ PARA LOS DOS (MITAD Y MITAD)
              </button>
              <button type="button" onClick={() => setReparto("pagador")} className={opcion(reparto === "pagador")}>
                👤 SOLO PARA {quien.nombre.toUpperCase()}
              </button>
              <button type="button" onClick={() => setReparto("otro")} className={opcion(reparto === "otro")}>
                🎁 TODO PARA {otro.nombre.toUpperCase()}
              </button>
            </div>

            <span className={etiqueta}>Categoría</span>
            <div className="mb-3 grid grid-cols-4 gap-2">
              {CATEGORIAS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCat(c.id)}
                  className={`flex flex-col items-center rounded-lg border py-1.5 text-[0.6rem] font-bold uppercase tracking-wide ${
                    cat === c.id ? "border-neon-verde bg-neon-verde/15 text-neon-verde" : "border-borde text-white/50"
                  }`}
                >
                  <span className="text-2xl leading-tight">{c.emoji}</span>
                  {c.nombre}
                </button>
              ))}
            </div>
          </>
        )}

        <label className="mb-3 block">
          <span className={etiqueta}>Fecha</span>
          <input type="date" required value={fecha} onChange={(e) => setFecha(e.target.value)} className={campo} />
        </label>

        {error && <p className="mb-3 text-sm text-neon-rosa">{error}</p>}

        <button
          disabled={guardando}
          className="w-full rounded-lg border-2 border-neon-verde bg-neon-verde/10 py-3 font-display text-lg font-bold tracking-[0.2em] text-neon-verde glow-verde transition active:scale-95 disabled:opacity-60"
        >
          {guardando ? "GUARDANDO…" : editar ? "GUARDAR CAMBIOS" : esPago ? "REGISTRAR PAGO" : "GUARDAR GASTO"}
        </button>
        {editar && onBorrar && (
          <button
            type="button"
            onClick={() => onBorrar(editar)}
            className="mt-3 w-full text-center text-xs font-bold uppercase tracking-widest text-neon-rosa/70"
          >
            Borrar
          </button>
        )}
      </form>
    </div>
  );
}

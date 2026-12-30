"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { supabase } from "@/lib/supabase";
import type { Recuerdo } from "@/lib/types";
import { EMOJIS, VIAJE, hoyLocal } from "@/lib/viaje";
import { comprimirFoto } from "@/lib/fotos";
import { acortar, buscarDireccion, direccionDe, type ResultadoDireccion } from "@/lib/geocoding";

const SelectorUbicacion = dynamic(() => import("./SelectorUbicacion"), {
  ssr: false,
  loading: () => <div className="h-full animate-pulse bg-panel" />,
});

type FotoNueva = { archivo: File; vista: string };

export default function RecuerdoModal({
  miId,
  editar,
  urls,
  onCerrar,
  onGuardado,
}: {
  miId: string;
  editar: Recuerdo | null;
  urls: Record<string, string>;
  onCerrar: () => void;
  onGuardado: (r: Recuerdo) => void;
}) {
  const [titulo, setTitulo] = useState(editar?.titulo ?? "");
  const [texto, setTexto] = useState(editar?.texto ?? "");
  const [emoji, setEmoji] = useState(editar?.emoji ?? "🏖️");
  const [puntaje, setPuntaje] = useState<number | null>(editar?.puntaje ?? 5);
  const [fecha, setFecha] = useState(editar?.fecha ?? hoyLocal());
  const [lugar, setLugar] = useState(editar?.lugar ?? "");
  const [punto, setPunto] = useState<{ lat: number; lng: number } | null>(
    editar ? { lat: editar.lat, lng: editar.lng } : null
  );
  const [fotosExistentes, setFotosExistentes] = useState<string[]>(editar?.fotos ?? []);
  const [fotosNuevas, setFotosNuevas] = useState<FotoNueva[]>([]);
  const [buscandoGps, setBuscandoGps] = useState(false);
  const [resultados, setResultados] = useState<ResultadoDireccion[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [lugarElegido, setLugarElegido] = useState(!!editar); // el texto de "lugar" ya corresponde al pin
  const [estado, setEstado] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function ubicar(p: { lat: number; lng: number }) {
    setPunto(p);
    setResultados([]);
    setLugarElegido(true);
    const d = await direccionDe(p.lat, p.lng);
    if (d) setLugar((actual) => actual || d);
  }

  async function buscar() {
    const q = lugar.trim();
    if (!q) return setError("Escribí un lugar o dirección para buscar.");
    setBuscando(true);
    setError(null);
    try {
      const r = await buscarDireccion(q, punto ? [punto.lat, punto.lng] : VIAJE.centro);
      setResultados(r);
      if (r.length === 0) setError("No encontré ese lugar. Probá con otro nombre o agregá la zona (ej: Bávaro).");
    } catch {
      setError("No se pudo buscar. Revisá la conexión e intentá de nuevo.");
    }
    setBuscando(false);
  }

  function elegir(r: ResultadoDireccion) {
    setPunto({ lat: r.lat, lng: r.lng });
    setLugar(acortar(r.nombre));
    setResultados([]);
    setLugarElegido(true);
    setError(null);
  }

  function usarGps() {
    if (!navigator.geolocation) return setError("Este dispositivo no tiene GPS disponible.");
    setBuscandoGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBuscandoGps(false);
        ubicar({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setBuscandoGps(false);
        setError("No pude obtener tu ubicación. Tocá el mapa para marcarla.");
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  }

  // Al crear un recuerdo nuevo, tomar la ubicación actual automáticamente
  useEffect(() => {
    if (!editar) usarGps();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function agregarFotos(lista: FileList | null) {
    if (!lista) return;
    const nuevas = Array.from(lista).map((archivo) => ({ archivo, vista: URL.createObjectURL(archivo) }));
    setFotosNuevas((prev) => [...prev, ...nuevas]);
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    let ubicacion = punto;
    // Si escribió un lugar pero no lo buscó, lo buscamos ahora y usamos el primer resultado
    if (lugar.trim() && (!ubicacion || !lugarElegido)) {
      setEstado("Buscando el lugar…");
      try {
        const r = await buscarDireccion(lugar.trim(), punto ? [punto.lat, punto.lng] : VIAJE.centro);
        if (r[0]) ubicacion = { lat: r[0].lat, lng: r[0].lng };
      } catch {
        /* si falla, seguimos con lo que haya */
      }
      setEstado(null);
    }
    if (!ubicacion) {
      return setError("Falta la ubicación: escribí el lugar y tocá BUSCAR, o tocá el mapa.");
    }
    try {
      // 1) Subir fotos nuevas (achicadas)
      const rutas: string[] = [];
      for (let i = 0; i < fotosNuevas.length; i++) {
        setEstado(`Subiendo foto ${i + 1} de ${fotosNuevas.length}…`);
        const blob = await comprimirFoto(fotosNuevas[i].archivo);
        const ruta = `${miId}/${crypto.randomUUID()}.jpg`;
        const { error: errSubida } = await supabase.storage
          .from("recuerdos")
          .upload(ruta, blob, { contentType: "image/jpeg" });
        if (errSubida) throw errSubida;
        rutas.push(ruta);
      }

      // 2) Borrar del almacenamiento las fotos que se quitaron al editar
      const quitadas = (editar?.fotos ?? []).filter((f) => !fotosExistentes.includes(f));
      if (quitadas.length) await supabase.storage.from("recuerdos").remove(quitadas);

      // 3) Guardar el recuerdo
      setEstado("Guardando recuerdo…");
      const datos = {
        titulo: titulo.trim(),
        texto: texto.trim() || null,
        emoji,
        puntaje,
        fecha,
        lat: ubicacion.lat,
        lng: ubicacion.lng,
        lugar: lugar.trim() || null,
        fotos: [...fotosExistentes, ...rutas],
      };
      const consulta = editar
        ? supabase.from("recuerdos").update(datos).eq("id", editar.id)
        : supabase.from("recuerdos").insert({ ...datos, autor: miId });
      const { data, error: errDb } = await consulta.select().single();
      if (errDb) throw errDb;
      onGuardado(data as Recuerdo);
      onCerrar();
    } catch (err) {
      setEstado(null);
      setError(err instanceof Error ? err.message : "No se pudo guardar el recuerdo");
    }
  }

  const campo = "w-full rounded-lg border border-borde bg-noche px-3 py-2.5 outline-none focus:border-neon-cian";
  const etiqueta = "mb-1 block text-xs uppercase tracking-widest text-white/50";

  return (
    <div className="fixed inset-0 z-[900] flex items-end bg-black/70 backdrop-blur-sm sm:items-center sm:justify-center">
      <form
        onSubmit={guardar}
        className="block max-h-[94dvh] w-full overflow-y-auto rounded-t-2xl border-t-2 border-neon-ambar bg-panel p-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] sm:max-w-lg sm:rounded-2xl sm:border-2"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold tracking-[0.2em] text-neon-ambar">
            {editar ? "EDITAR RECUERDO" : "NUEVO RECUERDO"}
          </h2>
          <button type="button" onClick={onCerrar} className="text-2xl text-white/40" aria-label="Cerrar">
            ×
          </button>
        </div>

        {/* Fotos */}
        <span className={etiqueta}>Fotos</span>
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
          {fotosExistentes.map((ruta) => (
            <Miniatura key={ruta} src={urls[ruta]} onQuitar={() => setFotosExistentes((p) => p.filter((x) => x !== ruta))} />
          ))}
          {fotosNuevas.map((f) => (
            <Miniatura key={f.vista} src={f.vista} onQuitar={() => setFotosNuevas((p) => p.filter((x) => x !== f))} />
          ))}
          <label className="grid h-24 w-24 shrink-0 cursor-pointer place-items-center rounded-lg border-2 border-dashed border-neon-ambar/60 text-center text-xs font-bold uppercase tracking-widest text-neon-ambar">
            <span>
              📸
              <br />
              Agregar
            </span>
            <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => agregarFotos(e.target.files)} />
          </label>
        </div>

        <label className="mb-3 block">
          <span className={etiqueta}>Título</span>
          <input
            required
            maxLength={120}
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ej: Primer atardecer en Bávaro"
            className={campo}
          />
        </label>

        <label className="mb-3 block">
          <span className={etiqueta}>Qué hicimos</span>
          <textarea rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} className={`${campo} resize-none`} />
        </label>

        {/* Emoji */}
        <div className="mb-1 flex items-center justify-between">
          <span className={etiqueta}>Ícono del pin</span>
          <span className="text-2xl">{emoji}</span>
        </div>
        {/* Contenedor con scroll (aparte de la grilla, para que no se achique) */}
        <div className="mb-2 max-h-52 overflow-y-auto rounded-lg border border-borde p-1.5">
          <div className="grid grid-cols-8 gap-1.5">
            {EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setEmoji(em)}
                className={`flex h-10 w-full items-center justify-center rounded-lg border text-2xl leading-none transition ${
                  emoji === em ? "border-neon-ambar bg-neon-ambar/15 glow-ambar" : "border-transparent"
                }`}
              >
                {em}
              </button>
            ))}
          </div>
        </div>
        <label className="mb-3 flex items-center gap-2">
          <span className="shrink-0 text-xs uppercase tracking-widest text-white/50">Otro:</span>
          <input
            value={EMOJIS.includes(emoji) ? "" : emoji}
            onChange={(e) => {
              // Solo acepta emojis: toma el primero que haya en lo escrito/pegado
              const partes = [...new Intl.Segmenter().segment(e.target.value)].map((x) => x.segment);
              const primero = partes.find((x) => /\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(x));
              if (primero) setEmoji(primero);
              else if (e.target.value.trim()) setError("En \"Otro\" solo van emojis (usá el teclado de emojis 😊).");
            }}
            placeholder="Pegá o escribí cualquier emoji"
            className={`${campo} py-1.5`}
          />
        </label>

        <div className="mb-3 grid grid-cols-2 gap-3">
          <label>
            <span className={etiqueta}>Fecha</span>
            <input
              type="date"
              required
              value={fecha}
              min={VIAJE.inicio}
              onChange={(e) => setFecha(e.target.value)}
              className={campo}
            />
          </label>
          <div>
            <span className={etiqueta}>Puntaje</span>
            <div className="flex h-[2.9rem] items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPuntaje(puntaje === n ? null : n)}
                  className={`text-2xl ${puntaje && n <= puntaje ? "text-neon-ambar" : "text-white/20"}`}
                >
                  ★
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Ubicación */}
        <div className="mb-1 flex items-center justify-between">
          <span className={etiqueta}>Dónde</span>
          <button
            type="button"
            onClick={usarGps}
            disabled={buscandoGps}
            className="text-xs font-bold uppercase tracking-widest text-neon-cian disabled:opacity-50"
          >
            {buscandoGps ? "Buscando…" : "📍 Usar mi ubicación"}
          </button>
        </div>
        <div className="mb-2 flex gap-2">
          <input
            value={lugar}
            onChange={(e) => {
              setLugar(e.target.value);
              setLugarElegido(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                buscar();
              }
            }}
            placeholder="Lugar o dirección (ej: Playa Macao)"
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
          <ul className="mb-2 overflow-hidden rounded-lg border border-borde">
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
        <p className="mb-1 text-xs uppercase tracking-widest text-white/40">
          {punto ? "Pin marcado · podés arrastrarlo o tocar otro punto" : "…o tocá el mapa para marcar el punto"}
        </p>
        <div className="mb-3 h-48 overflow-hidden rounded-lg border border-neon-ambar/60">
          <SelectorUbicacion valor={punto} onCambiar={ubicar} centro={VIAJE.centro} />
        </div>

        {error && <p className="mb-3 text-sm text-neon-rosa">{error}</p>}

        <button
          disabled={!!estado}
          className="w-full rounded-lg border-2 border-neon-ambar bg-neon-ambar/10 py-3 font-display text-lg font-bold tracking-[0.2em] text-neon-ambar glow-ambar transition active:scale-95 disabled:opacity-60"
        >
          {estado ?? (editar ? "GUARDAR CAMBIOS" : "GUARDAR RECUERDO")}
        </button>
      </form>
    </div>
  );
}

function Miniatura({ src, onQuitar }: { src?: string; onQuitar: () => void }) {
  return (
    <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-borde bg-noche">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" className="h-full w-full object-cover" />}
      <button
        type="button"
        onClick={onQuitar}
        className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/70 text-sm text-white"
        aria-label="Quitar foto"
      >
        ×
      </button>
    </div>
  );
}

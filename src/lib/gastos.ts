import type { Gasto, Moneda, Perfil } from "./types";

export const MONEDAS: { id: Moneda; simbolo: string; nombre: string }[] = [
  { id: "USD", simbolo: "US$", nombre: "Dólares" },
  { id: "DOP", simbolo: "RD$", nombre: "Pesos dominicanos" },
  { id: "ARS", simbolo: "AR$", nombre: "Pesos argentinos" },
];

export const CATEGORIAS = [
  { id: "comida", emoji: "🍽️", nombre: "Comida" },
  { id: "bebidas", emoji: "🍹", nombre: "Tragos" },
  { id: "transporte", emoji: "🚕", nombre: "Taxis" },
  { id: "excursiones", emoji: "🤿", nombre: "Paseos" },
  { id: "compras", emoji: "🛍️", nombre: "Compras" },
  { id: "alojamiento", emoji: "🏨", nombre: "Hotel" },
  { id: "salud", emoji: "💊", nombre: "Farmacia" },
  { id: "otros", emoji: "💸", nombre: "Otros" },
] as const;

export const categoria = (id: string) =>
  id === "pago"
    ? { id: "pago", emoji: "🤝", nombre: "Pago entre ustedes" }
    : (CATEGORIAS.find((c) => c.id === id) ?? CATEGORIAS[CATEGORIAS.length - 1]);

export const simbolo = (m: Moneda) => MONEDAS.find((x) => x.id === m)?.simbolo ?? m;

export function dinero(n: number, m: Moneda = "USD") {
  const decimales = m === "USD" ? 2 : 0;
  return `${simbolo(m)} ${Number(n).toLocaleString("es-AR", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  })}`;
}

/* ---------- Cotizaciones (unidades de moneda por 1 USD) ---------- */

const CLAVE = "misiones-cotizaciones";

export type Cotizaciones = Partial<Record<Moneda, number>> & { fecha?: string };

export function cotizacionesGuardadas(): Cotizaciones {
  try {
    return JSON.parse(localStorage.getItem(CLAVE) ?? "{}");
  } catch {
    return {};
  }
}

export function guardarCotizacion(m: Moneda, valor: number) {
  try {
    const c = cotizacionesGuardadas();
    localStorage.setItem(CLAVE, JSON.stringify({ ...c, [m]: valor }));
  } catch {
    /* sin almacenamiento disponible */
  }
}

/** Trae las cotizaciones de hoy de APIs gratuitas. Si falla, devuelve las últimas guardadas. */
export async function cotizacionesHoy(): Promise<Cotizaciones> {
  const guardadas = cotizacionesGuardadas();
  const nuevas: Cotizaciones = { ...guardadas };
  await Promise.all([
    fetch("https://open.er-api.com/v6/latest/USD")
      .then((r) => r.json())
      .then((d: { rates?: Record<string, number> }) => {
        if (d.rates?.DOP) nuevas.DOP = Math.round(d.rates.DOP * 100) / 100;
      })
      .catch(() => {}),
    fetch("https://dolarapi.com/v1/dolares/blue")
      .then((r) => r.json())
      .then((d: { venta?: number }) => {
        if (d.venta) nuevas.ARS = d.venta;
      })
      .catch(() => {}),
  ]);
  nuevas.fecha = new Date().toISOString().slice(0, 10);
  try {
    localStorage.setItem(CLAVE, JSON.stringify(nuevas));
  } catch {}
  return nuevas;
}

/* ---------- Balance ---------- */

/** Cuánto le debe "otro" a quien pagó, por este gasto (en USD). */
export function deudaDelOtro(g: Gasto) {
  const usd = Number(g.monto_usd);
  if (g.reparto === "mitad") return usd / 2;
  if (g.reparto === "otro") return usd;
  return 0;
}

/** Parte que "consume" cada persona de un gasto (en USD). */
export function parteDe(g: Gasto, personaId: string) {
  const usd = Number(g.monto_usd);
  const pago = g.pagador === personaId;
  if (g.reparto === "mitad") return usd / 2;
  if (g.reparto === "pagador") return pago ? usd : 0;
  return pago ? 0 : usd; // "otro"
}

export interface ResumenGastos {
  /** positivo: b le debe a a · negativo: a le debe a b (en USD) */
  saldo: number;
  a: Perfil;
  b: Perfil;
  pagado: Record<string, number>;
  consumo: Record<string, number>;
  total: number;
  porCategoria: { id: string; usd: number }[];
}

export function resumir(gastos: Gasto[], a: Perfil, b: Perfil): ResumenGastos {
  let saldo = 0;
  const pagado: Record<string, number> = { [a.id]: 0, [b.id]: 0 };
  const consumo: Record<string, number> = { [a.id]: 0, [b.id]: 0 };
  const cats = new Map<string, number>();
  let total = 0;

  for (const g of gastos) {
    const deuda = deudaDelOtro(g);
    saldo += g.pagador === a.id ? deuda : -deuda;
    if (g.categoria === "pago") continue; // los pagos entre ustedes no son "gasto"
    const usd = Number(g.monto_usd);
    total += usd;
    pagado[g.pagador] = (pagado[g.pagador] ?? 0) + usd;
    consumo[a.id] += parteDe(g, a.id);
    consumo[b.id] += parteDe(g, b.id);
    cats.set(g.categoria, (cats.get(g.categoria) ?? 0) + usd);
  }

  const porCategoria = [...cats.entries()].map(([id, usd]) => ({ id, usd })).sort((x, y) => y.usd - x.usd);
  return { saldo: Math.round(saldo * 100) / 100, a, b, pagado, consumo, total, porCategoria };
}

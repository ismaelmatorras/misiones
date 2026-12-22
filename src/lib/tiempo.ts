"use client";

import { useEffect, useState } from "react";
import type { Mision } from "./types";

/** Devuelve Date.now() y se actualiza cada `ms` milisegundos. */
export function useAhora(ms = 1000) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return ahora;
}

const enCurso = (m: Mision) => m.estado === "pendiente" || m.estado === "aceptada";

/** Venció el deadline sin cumplirse. */
export function estaVencida(m: Mision, ahora: number) {
  return enCurso(m) && !!m.vence_at && new Date(m.vence_at).getTime() <= ahora;
}

/** Fallida: marcada a mano con el botón, o vencida por tiempo. */
export function esFallida(m: Mision, ahora: number) {
  return m.estado === "fallida" || estaVencida(m, ahora);
}

/** Pendiente o aceptada, y sin vencer. */
export function estaActiva(m: Mision, ahora: number) {
  return enCurso(m) && !estaVencida(m, ahora);
}

function aMinutos(hora: string) {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

/** true/false si la misión tiene horario; null si no tiene. Soporta rangos que cruzan medianoche. */
export function enHorario(m: Mision, ahora: number): boolean | null {
  if (!m.hora_desde || !m.hora_hasta) return null;
  const d = new Date(ahora);
  const actual = d.getHours() * 60 + d.getMinutes();
  const desde = aMinutos(m.hora_desde);
  const hasta = aMinutos(m.hora_hasta);
  if (desde === hasta) return true;
  return desde < hasta ? actual >= desde && actual < hasta : actual >= desde || actual < hasta;
}

export const horaCorta = (h: string) => h.slice(0, 5);

/** 2d 03:14:22 / 03:14:22 */
export function formatoCuenta(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const dias = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const min = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${dias > 0 ? `${dias}d ` : ""}${dos(h)}:${dos(min)}:${dos(s)}`;
}

export function fechaCorta(iso: string) {
  return new Date(iso).toLocaleString("es-AR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

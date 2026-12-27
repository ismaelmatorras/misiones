// Íconos propios en línea neón (usan currentColor)
type P = { className?: string };
const base = {
  viewBox: "0 0 32 32",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/** Revolver: misiones recibidas (las que tenés que hacer) */
export function IconoRevolver({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M13 9.5h16v3.5H13" />
      <path d="M27 9.5v-2" />
      <rect x="7.5" y="8" width="6.5" height="7.5" rx="1.6" />
      <path d="M10 11.75h1.5" />
      <path d="M8.5 8 6.5 6" />
      <path d="M9 15.5 5.5 26.5h5.2l2.6-9.5" />
      <path d="M14 15.5c3 .3 3.4 4.3.2 4.8" />
      <path d="M14 15.5v2.5" />
    </svg>
  );
}

/** Celular con llamada saliente: misiones enviadas */
export function IconoCelular({ className }: P) {
  return (
    <svg {...base} className={className}>
      <rect x="6" y="5" width="13" height="23" rx="2.5" />
      <path d="M10.5 8.5h4" />
      <circle cx="12.5" cy="24" r="0.9" fill="currentColor" />
      <path d="M22 10 28 4" />
      <path d="M23.5 4H28v4.5" />
    </svg>
  );
}

/** Radar: mapa */
export function IconoRadar({ className }: P) {
  return (
    <svg {...base} className={className}>
      <circle cx="16" cy="16" r="12" />
      <circle cx="16" cy="16" r="6.5" opacity="0.6" />
      <path d="M16 16 24.5 7.5" />
      <path d="M16 4v3M16 25v3M4 16h3M25 16h3" opacity="0.6" />
      <circle cx="20.5" cy="20" r="1.4" fill="currentColor" />
    </svg>
  );
}

/** Signo dólar: estadísticas */
export function IconoDolar({ className }: P) {
  return (
    <svg {...base} className={className} strokeWidth={2.4}>
      <path d="M21.5 10c-1-1.8-3.1-2.8-5.5-2.8-3 0-5.3 1.6-5.3 4 0 5.6 11 3.1 11 8.9 0 2.5-2.4 4.2-5.6 4.2-2.5 0-4.7-1.1-5.8-3" />
      <path d="M16 4v24" />
    </svg>
  );
}

/** Palmera: viaje / recuerdos */
export function IconoPalmera({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M16 12c-.5 5 .3 10 2.5 16" />
      <path d="M16 12c-3-4-8-4.5-11-2 3.5-.2 6.5.7 8 2.5" />
      <path d="M16 12c3-4 8-4.5 11-2-3.5-.2-6.5.7-8 2.5" />
      <path d="M16 12c-1.5-3.5-.5-7 2.5-8.5-1 2.5-1 5 .5 7" />
      <path d="M16 12c-4.5-.5-8.5 2-9.5 6 2.5-2.5 5.5-3.7 8.5-4" />
      <path d="M16 12c4.5-.5 8.5 2 9.5 6-2.5-2.5-5.5-3.7-8.5-4" />
      <path d="M11 28h14" opacity="0.6" />
    </svg>
  );
}

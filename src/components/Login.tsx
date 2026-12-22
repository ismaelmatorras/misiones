"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { prepararAudio } from "@/lib/sonidos";

export default function Login() {
  const [modo, setModo] = useState<"entrar" | "registro">("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    prepararAudio(); // habilita el sonido de la intro que viene después del login
    setError(null);
    setInfo(null);
    setEnviando(true);
    if (modo === "entrar") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
    } else {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { nombre: nombre.trim() || undefined } },
      });
      if (error) setError(error.message);
      else if (!data.session) setInfo("Revisá tu mail para confirmar la cuenta.");
    }
    setEnviando(false);
  }

  return (
    <main className="relative flex min-h-dvh flex-col justify-end overflow-hidden bg-black px-5 pb-[max(env(safe-area-inset-bottom),1.25rem)] sm:flex-row sm:items-center sm:pb-0 sm:pr-[6vw]">
      {/* Fondo: la imagen desenfocada rellena los costados */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/login.jpg" alt="" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-2xl" />
      {/* Imagen completa: arriba en el celular, al centro en la compu */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/login.jpg"
        alt=""
        className="login-img absolute inset-0 h-full w-full object-contain object-top sm:object-[22%_center]"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent sm:bg-gradient-to-l sm:via-transparent" />

      <form
        onSubmit={enviar}
        className="relative mx-auto w-full max-w-sm space-y-3 rounded-2xl border border-neon-rosa/40 bg-noche/80 p-5 backdrop-blur-md glow-rosa sm:mx-0"
      >
        <div className="text-center">
          <h1 className="font-display text-4xl font-bold tracking-[0.2em] texto-neon-rosa">
            MISIONES
          </h1>
          <p className="mt-1 text-xs uppercase tracking-widest text-white/40">
            {modo === "entrar" ? "Identificate, agente" : "Nuevo agente"}
          </p>
        </div>

        {modo === "registro" && (
          <Campo label="Nombre en clave" value={nombre} onChange={setNombre} />
        )}
        <Campo label="Email" type="email" value={email} onChange={setEmail} required />
        <Campo
          label="Contraseña"
          type="password"
          value={password}
          onChange={setPassword}
          required
          minLength={6}
        />

        {error && <p className="text-sm text-neon-rosa">{error}</p>}
        {info && <p className="text-sm text-neon-verde">{info}</p>}

        <button
          disabled={enviando}
          className="w-full rounded-lg border border-neon-cian bg-neon-cian/10 py-3 font-display text-lg font-bold tracking-widest text-neon-cian glow-cian transition active:scale-95 disabled:opacity-50"
        >
          {enviando ? "…" : modo === "entrar" ? "ENTRAR" : "CREAR CUENTA"}
        </button>

        <button
          type="button"
          onClick={() => setModo(modo === "entrar" ? "registro" : "entrar")}
          className="w-full text-center text-xs uppercase tracking-widest text-white/50 hover:text-white"
        >
          {modo === "entrar" ? "¿No tenés cuenta? Registrate" : "Ya tengo cuenta"}
        </button>
      </form>
    </main>
  );
}

function Campo({
  label,
  value,
  onChange,
  ...rest
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs uppercase tracking-widest text-white/50">{label}</span>
      <input
        {...rest}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-borde bg-noche px-3 py-2.5 outline-none focus:border-neon-cian"
      />
    </label>
  );
}

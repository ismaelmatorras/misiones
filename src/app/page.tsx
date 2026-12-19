"use client";

import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import Login from "@/components/Login";
import Agenda from "@/components/Agenda";

export default function Home() {
  const [session, setSession] = useState<Session | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setCargando(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_evento, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (cargando) {
    return (
      <main className="grid min-h-dvh place-items-center">
        <p className="font-display text-2xl tracking-widest texto-neon-cian animate-pulse">
          CARGANDO…
        </p>
      </main>
    );
  }

  return session ? <Agenda session={session} /> : <Login />;
}

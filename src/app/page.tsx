"use client";

import { useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import Login from "@/components/Login";
import Agenda from "@/components/Agenda";
import Intro from "@/components/Intro";

export default function Home() {
  const [session, setSession] = useState<Session | null>(null);
  const [cargando, setCargando] = useState(true);
  const [introVista, setIntroVista] = useState(false);
  const [introAuto, setIntroAuto] = useState(false);
  const habiaSesion = useRef(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      habiaSesion.current = !!data.session;
      setCargando(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((evento, s) => {
      // Recién se logueó (venía sin sesión): la intro arranca sola
      if (evento === "SIGNED_IN" && !habiaSesion.current) {
        setIntroAuto(true);
        setIntroVista(false);
      }
      if (evento === "SIGNED_OUT") setIntroVista(false);
      habiaSesion.current = !!s;
      setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (cargando) {
    return <main className="min-h-dvh bg-noche" />;
  }

  if (!session) return <Login />;

  return (
    <>
      {introVista ? (
        <div className="app-entrada">
          <Agenda session={session} />
        </div>
      ) : (
        <Intro auto={introAuto} onEntrar={() => setIntroVista(true)} />
      )}
    </>
  );
}

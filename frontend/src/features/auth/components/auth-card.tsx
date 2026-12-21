import "@/core/components/brand/brand-motion.css";

import { type CSSProperties, type ReactNode, useEffect, useState } from "react";

import { markIntroSeen, shouldPlayIntro } from "@/core/lib/brand-motion";

import { AuthBrandPanel } from "./auth-brand-panel";
import { AuthIntro } from "./auth-intro";

interface AuthCardProps {
  title: string;
  children: ReactNode;
  subtitle?: string;
}

/**
 * Marco de las pantallas de acceso. `body` no hace scroll (lo gestiona el layout de
 * la app), así que esta vista lleva su propio contenedor con scroll: sin él, el
 * registro quedaba cortado en móviles bajos.
 *
 * La primera pantalla de acceso de la sesión abre con la intro de marca; las columnas
 * 5/11 y 6/11 son las mismas en las que se recoge al salir (brand-motion.css).
 */
export function AuthCard({ title, children, subtitle }: Readonly<AuthCardProps>) {
  const [intro, setIntro] = useState(shouldPlayIntro);
  useEffect(() => {
    if (intro) markIntroSeen();
  }, [intro]);

  return (
    <main className="grid h-dvh overflow-y-auto bg-background lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {intro ? <AuthIntro onDone={() => {
        setIntro(false);
      }} /> : null}
      <AuthBrandPanel />
      <div className="flex min-h-full items-center justify-center px-5 py-10 sm:px-10">
        <div className="auth-enter w-full max-w-[400px]" style={{ "--i": 2 } as CSSProperties}>
          <p className="font-display text-xl font-semibold tracking-tight lg:hidden">
            {"Gen"}<span className="text-primary">{"OVA"}</span>
          </p>
          <h1 className="mt-8 font-display text-3xl font-semibold tracking-tight text-balance lg:mt-0">
            {title}
          </h1>
          {subtitle ? <p className="mt-2 text-sm text-pretty text-muted-foreground">{subtitle}</p> : null}
          {children}
        </div>
      </div>
    </main>
  );
}

import "./auth-enter.css";

import { AnimatePresence } from "motion/react";
import { type CSSProperties, type ReactNode, useEffect, useState } from "react";

import { BrandMotionProvider } from "@/core/components/brand/brand-motion-provider";
import { markIntroSeen, shouldPlayIntro } from "@/core/lib/brand-motion";

import { AuthBrandPanel } from "./auth-brand-panel";
import { AuthIntro } from "./intro/auth-intro";

interface AuthCardProps {
  title: string;
  children: ReactNode;
  subtitle?: string;
}

/** Lo que tarda el azul de la intro en recogerse hasta la columna de marca. */
const AFTER_INTRO_S = 0.55;

/**
 * Marco de las pantallas de acceso. `body` no hace scroll (lo gestiona el layout de
 * la app), así que esta vista lleva su propio contenedor con scroll: sin él, el
 * registro quedaba cortado en móviles bajos.
 *
 * La primera pantalla de acceso de la sesión abre con la intro de marca; al salir, el
 * azul se recoge en la columna 5/11, que es donde vive el panel de marca.
 */
export function AuthCard({ title, children, subtitle }: Readonly<AuthCardProps>) {
  const [playedIntro] = useState(shouldPlayIntro);
  const [intro, setIntro] = useState(playedIntro);
  useEffect(() => {
    if (playedIntro) markIntroSeen();
  }, [playedIntro]);

  return (
    <BrandMotionProvider>
      <main className="grid h-dvh overflow-y-auto bg-background lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <AnimatePresence>
          {intro ? (
            <AuthIntro
              key="intro"
              onDone={() => {
                setIntro(false);
              }}
            />
          ) : null}
        </AnimatePresence>
        <AuthBrandPanel ready={!intro} delay={playedIntro ? AFTER_INTRO_S : 0} />
        <div className="flex min-h-full items-center justify-center px-5 py-10 sm:px-10">
          <div className="auth-enter w-full max-w-[400px]" style={{ "--i": 2 } as CSSProperties}>
            <p className="font-display text-xl font-semibold tracking-tight lg:hidden">
              {"Gen"}
              <span className="text-primary">{"OVA"}</span>
            </p>
            <h1 className="mt-8 font-display text-3xl font-semibold tracking-tight text-balance lg:mt-0">{title}</h1>
            {subtitle ? <p className="mt-2 text-sm text-pretty text-muted-foreground">{subtitle}</p> : null}
            {children}
          </div>
        </div>
      </main>
    </BrandMotionProvider>
  );
}

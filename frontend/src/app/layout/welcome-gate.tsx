import { lazy, Suspense, useEffect, useState } from "react";

import { clearWelcome, isWelcomePending } from "@/core/lib/brand-motion";

// Diferida: motion y la escena solo se descargan cuando hay bienvenida que mostrar.
const WelcomeTransition = lazy(() => import("./welcome-transition").then((mod) => ({ default: mod.WelcomeTransition })));

/** Muestra la bienvenida solo si el login la pidió justo antes de entrar (no al recargar). */
export function WelcomeGate() {
  const [show, setShow] = useState(isWelcomePending);
  useEffect(() => {
    clearWelcome();
  }, []);
  if (!show) return null;
  return (
    <Suspense fallback={<div className="fixed inset-0 z-[100] bg-brand-surface" />}>
      <WelcomeTransition
        onDone={() => {
          setShow(false);
        }}
      />
    </Suspense>
  );
}

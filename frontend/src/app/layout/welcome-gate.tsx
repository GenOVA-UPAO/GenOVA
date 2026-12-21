import { useEffect, useState } from "react";

import { clearWelcome, isWelcomePending } from "@/core/lib/brand-motion";

import { WelcomeTransition } from "./welcome-transition";

/** Muestra la bienvenida solo si el login la pidió justo antes de entrar (no al recargar). */
export function WelcomeGate() {
  const [show, setShow] = useState(isWelcomePending);
  useEffect(() => {
    clearWelcome();
  }, []);
  if (!show) return null;
  return (
    <WelcomeTransition
      onDone={() => {
        setShow(false);
      }}
    />
  );
}

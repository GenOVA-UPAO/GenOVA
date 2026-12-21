import "@/core/components/brand/brand-motion.css";
import "./welcome-transition.css";

import { useTranslation } from "react-i18next";

import { useCurrentUser } from "@/core/auth/auth-store";
import { animationAt as at } from "@/core/components/brand/five-e-geometry";
import { cn } from "@/core/lib/cn";
import { useBrandOverlay } from "@/core/lib/use-brand-overlay";

import { WelcomeScene } from "./welcome-scene";
import { WELCOME_TIMING as T } from "./welcome-timing";

/**
 * Bienvenida a pantalla completa al iniciar sesión, sobre el azul UPAO. Dura ~3 s y
 * se salta con cualquier tecla, clic o toque. El saludo se anuncia (role="status").
 */
export function WelcomeTransition({ onDone }: Readonly<{ onDone: () => void }>) {
  const { t } = useTranslation("shell");
  const user = useCurrentUser();
  const { leaving, onAnimationEnd } = useBrandOverlay(T.done, onDone);
  const firstName = user?.full_name?.trim().split(/\s+/)[0];

  return (
    <div
      role="status"
      className={cn(
        "genova-welcome fixed inset-0 z-[100] grid place-items-center bg-brand-surface px-6 text-brand-surface-foreground",
        leaving && "genova-welcome--leaving",
      )}
      onAnimationEnd={onAnimationEnd}
    >
      <div className="flex flex-col items-center">
        <WelcomeScene />
        <p className="brand-rise mt-4 font-display text-2xl font-medium text-pretty" style={at(T.greeting)}>
          {firstName ? t("hola_nombre", { name: firstName }) : t("te_damos_la_bienvenida")}
        </p>
      </div>
    </div>
  );
}

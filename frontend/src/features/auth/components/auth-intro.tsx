import { useTranslation } from "react-i18next";

import { animationAt as at } from "@/core/components/brand/five-e-geometry";
import { FiveEMark } from "@/core/components/brand/five-e-mark";
import { cn } from "@/core/lib/cn";
import { useBrandOverlay } from "@/core/lib/use-brand-overlay";

/** Duración de la intro antes de salir sola (ms). */
const INTRO_MS = 2800;

/**
 * Intro de la primera pantalla de acceso: la marca 5E se construye sobre el azul
 * UPAO, el logotipo entra en barrido y, al terminar (o al tocar/pulsar una tecla),
 * el azul se recoge hasta la columna de marca del login.
 */
export function AuthIntro({ onDone }: Readonly<{ onDone: () => void }>) {
  const { t } = useTranslation("auth");
  const { leaving, leave, onAnimationEnd } = useBrandOverlay(INTRO_MS, onDone);

  return (
    <div
      className={cn(
        "genova-intro fixed inset-0 z-[100] grid place-items-center bg-brand-surface px-6 text-brand-surface-foreground",
        leaving && "genova-intro--leaving",
      )}
      onAnimationEnd={onAnimationEnd}
    >
      <div className="genova-intro__content flex flex-col items-center text-center">
        <FiveEMark className="w-[min(56vw,240px)]" />
        <p aria-hidden="true" className="brand-wipe mt-8 font-display text-5xl font-semibold tracking-tight" style={at(950)}>
          {"Gen"}
          <span className="text-brand-surface-accent">{"OVA"}</span>
        </p>
        <span aria-hidden="true" className="brand-grow-x mt-6 block h-[3px] w-24 rounded-full bg-brand-surface-accent" style={at(1600)} />
        <p className="brand-rise mt-5 max-w-[32ch] text-base font-medium text-pretty text-brand-surface-foreground/90" style={at(1800)}>
          {t("intro.tagline")}
        </p>
      </div>
      <button
        type="button"
        onClick={leave}
        className="genova-intro__skip brand-fade absolute bottom-6 min-h-11 rounded-md px-4 text-xs text-brand-surface-foreground/80 focus-visible:ring-2 focus-visible:ring-brand-surface-foreground focus-visible:outline-none"
        style={at(900)}
      >
        {t("intro.skip")}
      </button>
    </div>
  );
}

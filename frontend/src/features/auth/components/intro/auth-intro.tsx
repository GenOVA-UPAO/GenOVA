import * as m from "motion/react-m";
import { useTranslation } from "react-i18next";

import { EASE_IN_OUT, EASE_OUT } from "@/core/components/brand/brand-easing";
import { useSkippableTimer } from "@/core/lib/use-skippable-timer";

import { IntroStage } from "./intro-stage";
import { INTRO } from "./intro-timing";

/** En escritorio el azul se recoge hasta la columna de marca (5/11 del ancho, ver AuthCard). */
function exitFor(): { clipPath?: string; opacity?: number } {
  return window.matchMedia("(min-width: 64rem)").matches ? { clipPath: "inset(0% 54.5455% 0% 0%)" } : { opacity: 0 };
}

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: EASE_OUT, delay },
});

/**
 * Intro de la primera pantalla de acceso: el docente describe un tema, GenOVA genera las
 * cinco fases 5E y las empaqueta en un OVA; después aparece el logotipo. Dura ~4 s y se
 * salta con cualquier tecla, clic o toque. Se monta dentro de un AnimatePresence.
 */
export function AuthIntro({ onDone }: Readonly<{ onDone: () => void }>) {
  const { t } = useTranslation("auth");
  const skip = useSkippableTimer(INTRO.done * 1000, onDone);

  return (
    <m.div
      className="genova-intro fixed inset-0 z-[100] grid place-items-center overflow-hidden bg-brand-surface px-6 text-brand-surface-foreground"
      initial={{ clipPath: "inset(0% 0% 0% 0%)" }}
      animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
      exit={{ ...exitFor(), transition: { duration: 0.7, ease: EASE_IN_OUT } }}
    >
      <m.div
        className="flex flex-col items-center text-center"
        exit={{ opacity: 0, y: -24, scale: 0.96, filter: "blur(6px)", transition: { duration: 0.35, ease: EASE_OUT } }}
      >
        <IntroStage />
        <m.p aria-hidden="true" className="mt-2 font-display text-5xl font-semibold tracking-tight" {...rise(INTRO.word)}>
          {"Gen"}
          <span className="text-brand-surface-accent">{"OVA"}</span>
        </m.p>
        <m.span
          aria-hidden="true"
          className="mt-5 block h-[3px] w-24 rounded-full bg-brand-surface-accent"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.5, ease: EASE_IN_OUT, delay: INTRO.line }}
        />
        <m.p className="mt-4 max-w-[34ch] text-base font-medium text-pretty text-brand-surface-foreground/90" {...rise(INTRO.tagline)}>
          {t("intro.tagline")}
        </m.p>
      </m.div>
      <m.button
        type="button"
        onClick={skip}
        className="absolute bottom-6 min-h-11 rounded-md px-4 text-xs text-brand-surface-foreground/80 focus-visible:ring-2 focus-visible:ring-brand-surface-foreground focus-visible:outline-none"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ delay: 0.9, duration: 0.6 }}
      >
        {t("intro.skip")}
      </m.button>
    </m.div>
  );
}

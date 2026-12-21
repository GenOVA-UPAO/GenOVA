import type { Variants } from "motion/react";
import { stagger, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import { useTranslation } from "react-i18next";

import { EASE_OUT } from "@/core/components/brand/brand-easing";
import { BRAND_PHASES } from "@/core/components/brand/brand-phases";
import { GenovaMark } from "@/core/components/brand/genova-mark";

import { usePhaseCycle } from "../lib/use-phase-cycle";
import { AuthPhaseList } from "./auth-phase-list";

const panel: Variants = {
  hidden: {},
  shown: (delay: number) => ({ transition: { delayChildren: stagger(0.06, { startDelay: delay }) } }),
};
const item: Variants = {
  hidden: { opacity: 0, y: 14 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE_OUT } },
};

interface AuthBrandPanelProps {
  /** false mientras la intro tapa la pantalla: la entrada espera. */
  ready?: boolean;
  /** Segundos de espera de la entrada (tras la intro, lo que tarda en recogerse). */
  delay?: number;
}

/**
 * Columna de marca de las pantallas de acceso (solo escritorio): explica qué hace
 * GenOVA con el propio modelo 5E, que es lo que el docente va a obtener. Entra de forma
 * escalonada y un resaltado recorre las fases, como si se estuvieran generando.
 */
export function AuthBrandPanel({ ready = true, delay = 0 }: Readonly<AuthBrandPanelProps>) {
  const { t } = useTranslation("auth");
  const reduced = useReducedMotion() ?? false;
  const animated = import.meta.env.MODE !== "test" && !reduced;
  const active = usePhaseCycle(BRAND_PHASES.length, animated && ready);

  return (
    <m.aside
      className="relative hidden overflow-hidden bg-brand-surface text-brand-surface-foreground lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-10 xl:px-16"
      variants={panel}
      custom={delay}
      initial={animated ? "hidden" : false}
      animate={ready || !animated ? "shown" : "hidden"}
    >
      <m.div variants={item} className="flex items-center gap-3">
        {ready ? <GenovaMark className="size-9" delay={delay + 0.1} /> : <span className="size-9" />}
        <p className="font-display text-2xl font-semibold tracking-tight">GenOVA</p>
      </m.div>
      <div className="max-w-lg">
        <m.h2 variants={item} className="font-display text-4xl leading-[1.1] font-semibold tracking-tight xl:text-[2.75rem]">
          {t("brand.headline")}
        </m.h2>
        <AuthPhaseList active={active} item={item} />
      </div>
      <m.p variants={item} className="text-xs text-brand-surface-foreground/70">
        {t("brand.footer")}
      </m.p>
    </m.aside>
  );
}

import * as m from "motion/react-m";
import { useTranslation } from "react-i18next";

import { BRAND_PHASES } from "@/core/components/brand/brand-phases";
import { PhaseTile } from "@/core/components/brand/phase-tile";

import { INTRO, keyTimes, STAGE } from "./intro-timing";

const BOUNCE = [0.34, 1.56, 0.64, 1] as const;
const GATHER = [0.55, 0, 1, 0.45] as const;

/**
 * Las cinco fases salen del botón «generar», se colocan en fila, se iluminan una tras
 * otra (se generan) y se recogen en el centro, donde aparece el OVA.
 */
export function IntroPhases() {
  const { t } = useTranslation("auth");
  return (
    <>
      {BRAND_PHASES.map((phase, i) => {
        const rowX = (i - 2) * STAGE.tileGap;
        const start = INTRO.burst + i * INTRO.tileStagger;
        const gather = INTRO.converge + i * 0.04;
        const timing = keyTimes(start, [start, start + 0.45, gather, gather + 0.4]);
        return (
          <m.div
            key={phase.key}
            className="absolute -mt-7 -ml-10 flex w-20 flex-col items-center gap-2"
            initial={{ x: STAGE.buttonX, y: 0, scale: 0.3, opacity: 0 }}
            animate={{
              x: [STAGE.buttonX, rowX, rowX, 0],
              y: [0, 0, 0, 0],
              scale: [0.3, 1, 1, 0.3],
              opacity: [0, 1, 1, 0],
            }}
            transition={{ ...timing, delay: start, ease: [BOUNCE, "linear", GATHER] }}
          >
            <PhaseTile phase={phase} glowAt={INTRO.glow + i * INTRO.glowStep} />
            <span className="text-xs font-medium whitespace-nowrap text-brand-surface-foreground/85">
              {t(`brand.phases.${phase.key}.name`)}
            </span>
          </m.div>
        );
      })}
    </>
  );
}

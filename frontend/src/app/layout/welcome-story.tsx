import * as m from "motion/react-m";

import { EASE_OUT } from "@/core/components/brand/brand-easing";
import { BRAND_PHASES } from "@/core/components/brand/brand-phases";
import { GenovaMark } from "@/core/components/brand/genova-mark";
import { PhaseTile } from "@/core/components/brand/phase-tile";

import { WELCOME } from "./welcome-timing";

const RADIUS = 112;
const SPREAD_DEG = 150;
const FLY_IN = [0.55, 0, 1, 0.45] as const;

/** Posición de cada fase en un arco sobre la marca (de izquierda a derecha). */
function arcPoint(i: number): { x: number; y: number } {
  const deg = 90 + SPREAD_DEG / 2 - (i * SPREAD_DEG) / (BRAND_PHASES.length - 1);
  const rad = (deg * Math.PI) / 180;
  return { x: Math.round(RADIUS * Math.cos(rad)), y: Math.round(-RADIUS * Math.sin(rad)) };
}

/**
 * Escena de la bienvenida: las cinco fases 5E aparecen en arco sobre el OVA y entran en
 * él una a una; al completarse, salta la chispa. Decorativa.
 */
export function WelcomeStory() {
  return (
    <div aria-hidden="true" className="relative h-52 w-80 max-sm:scale-90">
      <div className="absolute top-[70%] left-1/2 size-0">
        {BRAND_PHASES.map((phase, i) => {
          const { x, y } = arcPoint(i);
          const appear = WELCOME.tilesIn + i * WELCOME.tileStagger;
          const fly = WELCOME.fly + i * WELCOME.flyStagger;
          const hold = fly - appear;
          const total = hold + 0.45;
          return (
            <m.div
              key={phase.key}
              className="absolute -mt-7 -ml-7"
              initial={{ x: 0, y: 0, scale: 0.2, opacity: 0 }}
              animate={{ x: [0, x, x, 0], y: [0, y, y, 0], scale: [0.2, 0.8, 0.8, 0.2], opacity: [0, 1, 1, 0] }}
              transition={{
                duration: total,
                times: [0, 0.4 / total, hold / total, 1],
                ease: [EASE_OUT, "linear", FLY_IN],
                delay: appear,
              }}
            >
              <PhaseTile phase={phase} />
            </m.div>
          );
        })}
        <m.div
          className="absolute -mt-11 -ml-11 size-22 text-brand-surface-foreground"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: [0.6, 1, 1, 1.08, 1] }}
          transition={{
            opacity: { duration: 0.3, delay: WELCOME.mark },
            scale: { duration: WELCOME.sparkle + 0.3, times: [0, 0.2, 0.83, 0.92, 1], delay: WELCOME.mark },
          }}
        >
          <GenovaMark className="size-full" delay={WELCOME.mark} sparkleDelay={WELCOME.sparkle} />
        </m.div>
        <m.span
          className="absolute -mt-11 -ml-11 size-22 rounded-full border-2 border-brand-surface-accent"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: [0, 0.9, 0], scale: [0.8, 0.8, 2.2] }}
          transition={{ duration: 0.9, times: [0, 0.05, 1], ease: EASE_OUT, delay: WELCOME.sparkle }}
        />
      </div>
    </div>
  );
}

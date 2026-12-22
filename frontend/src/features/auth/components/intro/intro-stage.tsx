import * as m from "motion/react-m";
import { useTranslation } from "react-i18next";

import { EASE_OUT, SPRING_POP } from "@/core/components/brand/brand-easing";
import { GenovaMark } from "@/core/components/brand/genova-mark";

import { IntroPhases } from "./intro-phases";
import { IntroPrompt } from "./intro-prompt";
import { INTRO } from "./intro-timing";

/**
 * Escenario de la intro: del tema escrito a las cinco fases y de ahí al OVA. Ancho fijo
 * de 480 px para que las coordenadas cuadren; en móvil se escala entero (y los márgenes negativos
 * descuentan lo que encoge, para que no desborde ni se descentre).
 */
export function IntroStage() {
  const { t } = useTranslation("auth");
  return (
    <div aria-hidden="true" className="relative h-56 w-[480px] shrink-0 max-sm:-mx-[77px] max-sm:-my-9 max-sm:scale-[0.68]">
      <div className="absolute inset-0 grid place-items-center">
        <IntroPrompt topic={t("intro.topic")} />
      </div>
      {/* Ancla en el centro: fichas y OVA se colocan respecto a este punto. */}
      <div className="absolute top-1/2 left-1/2 size-0">
        <IntroPhases />
        <m.div
          className="absolute -mt-12 -ml-12 size-24 text-brand-surface-foreground"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...SPRING_POP, delay: INTRO.mark }}
        >
          <GenovaMark className="size-full" delay={INTRO.mark} sparkleDelay={INTRO.sparkle} />
        </m.div>
        <m.span
          className="absolute -mt-12 -ml-12 size-24 rounded-full border-2 border-brand-surface-accent"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: [0, 0.9, 0], scale: [0.8, 0.8, 2] }}
          transition={{ duration: 0.9, times: [0, 0.05, 1], ease: EASE_OUT, delay: INTRO.sparkle }}
        />
      </div>
    </div>
  );
}

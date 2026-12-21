import { animate, useMotionValue, useTransform } from "motion/react";
import * as m from "motion/react-m";
import { useEffect } from "react";

import { EASE_OUT } from "@/core/components/brand/brand-easing";
import { GenerateGlyph } from "@/core/components/brand/generate-glyph";

import { INTRO, keyTimes } from "./intro-timing";

/** El campo donde el docente describe el tema: se escribe solo y se pulsa «generar». */
export function IntroPrompt({ topic }: Readonly<{ topic: string }>) {
  const typed = useMotionValue(0);
  const text = useTransform(typed, (n) => topic.slice(0, Math.round(n)));

  useEffect(() => {
    const controls = animate(typed, topic.length, { duration: INTRO.typeDur, delay: INTRO.type, ease: "linear" });
    return () => {
      controls.stop();
    };
  }, [typed, topic]);

  const life = keyTimes(INTRO.pillIn, [INTRO.pillIn, INTRO.pillIn + 0.35, INTRO.burst, INTRO.burst + 0.3]);
  const press = keyTimes(INTRO.press, [INTRO.press, INTRO.press + 0.1, INTRO.press + 0.25]);

  return (
    <m.div
      className="flex h-14 w-[420px] items-center gap-3 rounded-full border border-brand-surface-foreground/25 bg-brand-surface-foreground/10 pr-2 pl-6 text-lg"
      initial={{ opacity: 0, y: 12, scale: 0.96 }}
      animate={{ opacity: [0, 1, 1, 0], y: [12, 0, 0, -10], scale: [0.96, 1, 1, 0.92] }}
      transition={{ ...life, delay: INTRO.pillIn, ease: EASE_OUT }}
    >
      <span className="min-w-0 flex-1 truncate">
        <m.span>{text}</m.span>
        <m.span
          className="ml-0.5 inline-block h-5 w-0.5 translate-y-0.5 bg-current"
          animate={{ opacity: [1, 0] }}
          transition={{ duration: 0.5, repeat: 3, repeatType: "reverse" }}
        />
      </span>
      <m.span
        className="grid size-10 place-items-center rounded-full bg-brand-surface-accent text-brand-surface"
        animate={{ scale: [1, 0.82, 1.08] }}
        transition={{ ...press, delay: INTRO.press }}
      >
        <GenerateGlyph />
      </m.span>
    </m.div>
  );
}

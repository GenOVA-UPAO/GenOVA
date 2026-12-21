import * as m from "motion/react-m";

import { cn } from "@/core/lib/cn";

import { EASE_OUT, SPRING_POP } from "./brand-easing";

interface GenovaMarkProps {
  className?: string;
  /** Segundos hasta que entran las hojas. */
  delay?: number;
  /** Segundos hasta que salta la chispa (por defecto, justo después de las hojas). */
  sparkleDelay?: number;
}

const CARDS = [
  { x: 20, y: 4, opacity: 0.3 },
  { x: 13, y: 10, opacity: 0.55 },
  { x: 6, y: 16, opacity: 1 },
] as const;
const LINES = [{ w: 22 }, { w: 22 }, { w: 14 }] as const;
const SPARKLE = "M52 2 C53.2 8.2 55.8 10.8 62 12 C55.8 13.2 53.2 15.8 52 22 C50.8 15.8 48.2 13.2 42 12 C48.2 10.8 50.8 8.2 52 2 Z";

/**
 * Marca de GenOVA: un OVA (hojas apiladas con su contenido) y la chispa naranja de la
 * generación. Decorativa; hereda el color del texto.
 */
export function GenovaMark({ className, delay = 0, sparkleDelay }: Readonly<GenovaMarkProps>) {
  const sparkleAt = sparkleDelay ?? delay + 0.45;
  return (
    <svg viewBox="0 0 64 64" className={cn("overflow-visible", className)} aria-hidden="true" focusable="false">
      {CARDS.map((card, i) => (
        <m.rect
          key={card.x}
          x={card.x}
          y={card.y}
          width={36}
          height={44}
          rx={7}
          fill="currentColor"
          fillOpacity={card.opacity}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...SPRING_POP, delay: delay + i * 0.08 }}
        />
      ))}
      {LINES.map((line, i) => (
        <m.rect
          key={`line-${String(i)}`}
          className="fill-brand-surface"
          x={13}
          y={27 + i * 9}
          width={line.w}
          height={4}
          rx={2}
          style={{ originX: 0 }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.35, ease: EASE_OUT, delay: delay + 0.25 + i * 0.07 }}
        />
      ))}
      <m.path
        className="fill-brand-surface-accent"
        d={SPARKLE}
        initial={{ scale: 0, rotate: -90 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ ...SPRING_POP, delay: sparkleAt }}
      />
    </svg>
  );
}

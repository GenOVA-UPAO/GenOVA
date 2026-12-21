import "./brand-motion.css";

import { cn } from "@/core/lib/cn";

import { MARK_HEIGHT, MARK_WIDTH } from "./five-e-geometry";
import { FiveEMarkShapes } from "./five-e-mark-shapes";

interface FiveEMarkProps {
  className?: string;
  /** Retraso (ms) de toda la secuencia. */
  start?: number;
}

/**
 * Marca animada de GenOVA (decorativa): cinco barras 5E que suben, la línea que
 * las recorre y el punto naranja de la cima. Hereda el color del texto.
 */
export function FiveEMark({ className, start = 0 }: Readonly<FiveEMarkProps>) {
  return (
    <svg
      viewBox={`0 0 ${String(MARK_WIDTH)} ${String(MARK_HEIGHT)}`}
      className={cn("brand-mark overflow-visible", className)}
      aria-hidden="true"
      focusable="false"
    >
      <FiveEMarkShapes start={start} />
    </svg>
  );
}

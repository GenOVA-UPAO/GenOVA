import * as m from "motion/react-m";

import type { BrandPhase } from "./brand-phases";

interface PhaseTileProps {
  phase: BrandPhase;
  /** Segundo en que la ficha se ilumina (la fase «se genera»). Sin él, no se ilumina. */
  glowAt?: number;
}

/** Ficha de una fase 5E: el icono que usa la app, sobre la superficie de marca. Decorativa. */
export function PhaseTile({ phase, glowAt }: Readonly<PhaseTileProps>) {
  const { Icon } = phase;
  return (
    <div className="relative grid size-14 place-items-center rounded-2xl border border-brand-surface-foreground/25 bg-brand-surface-foreground/10 text-brand-surface-foreground">
      {glowAt === undefined ? null : (
        <m.span
          className="absolute -inset-1 rounded-[1.15rem] border-2 border-brand-surface-accent bg-brand-surface-accent/20"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.25, delay: glowAt }}
        />
      )}
      <Icon size={26} weight="duotone" className="relative" />
    </div>
  );
}

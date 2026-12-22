import type { Variants } from "motion/react";
import * as m from "motion/react-m";
import { useRef } from "react";
import { useTranslation } from "react-i18next";

import { SPRING_SOFT } from "@/core/components/brand/brand-easing";
import { BRAND_PHASES } from "@/core/components/brand/brand-phases";
import { cn } from "@/core/lib/cn";

import { useRowBoxes } from "../lib/use-phase-cycle";

interface AuthPhaseListProps {
  /** Fase resaltada (la que «se está generando»), o null sin animación. */
  active: number | null;
  /** Variantes de entrada que hereda cada fila del panel. */
  item: Variants;
}

/** Las cinco fases 5E del panel de marca, con su icono y un resaltado que las recorre. */
export function AuthPhaseList({ active, item }: Readonly<AuthPhaseListProps>) {
  const { t } = useTranslation("auth");
  const listRef = useRef<HTMLOListElement>(null);
  const boxes = useRowBoxes(listRef);
  const box = active === null ? undefined : boxes[active];

  return (
    <div className="relative mt-8 -ml-3">
      {box ? (
        <m.div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 rounded-xl bg-brand-surface-foreground/10"
          initial={false}
          animate={{ y: box.top, height: box.height }}
          transition={SPRING_SOFT}
        />
      ) : null}
      <ol ref={listRef} className="relative space-y-1">
        {BRAND_PHASES.map(({ key, Icon }, index) => (
          <m.li key={key} variants={item} className="grid grid-cols-[2.25rem_1fr] items-center gap-x-3 rounded-xl px-3 py-2">
            <span
              aria-hidden="true"
              className={cn(
                "grid size-9 place-items-center rounded-full border transition-colors duration-300",
                index === active
                  ? "border-transparent bg-brand-surface-accent text-brand-surface"
                  : "border-brand-surface-foreground/30 text-brand-surface-foreground",
              )}
            >
              <Icon size={18} weight={index === active ? "fill" : "regular"} />
            </span>
            <p className="text-sm leading-snug">
              <span className="font-semibold">{t(`brand.phases.${key}.name`)}.</span>{" "}
              <span className="text-brand-surface-foreground/80">{t(`brand.phases.${key}.text`)}</span>
            </p>
          </m.li>
        ))}
      </ol>
    </div>
  );
}

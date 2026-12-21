import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";

import { FiveEMark } from "@/core/components/brand/five-e-mark";

const PHASE_KEYS = ["hook", "exploration", "explanation", "elaboration", "evaluation"] as const;

/** Orden de entrada escalonada (ver `.auth-enter` en brand-motion.css). */
const order = (i: number) => ({ "--i": i }) as CSSProperties;

/**
 * Columna de marca de las pantallas de acceso (solo escritorio): explica qué hace
 * GenOVA con el propio modelo 5E, que es lo que el docente va a obtener. Entra de
 * forma escalonada y las cinco fases se iluminan por turnos.
 */
export function AuthBrandPanel() {
  const { t } = useTranslation("auth");

  return (
    <aside className="relative hidden overflow-hidden bg-brand-surface text-brand-surface-foreground lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-10 xl:px-16">
      <div className="auth-enter flex items-center gap-3" style={order(0)}>
        <FiveEMark className="h-8 w-auto" start={200} />
        <p className="font-display text-2xl font-semibold tracking-tight">GenOVA</p>
      </div>
      <div className="max-w-lg">
        <h2 className="auth-enter font-display text-4xl leading-[1.1] font-semibold tracking-tight xl:text-[2.75rem]" style={order(1)}>
          {t("brand.headline")}
        </h2>
        <ol className="mt-10 space-y-5">
          {PHASE_KEYS.map((phaseKey, index) => (
            <li key={phaseKey} className="auth-enter grid grid-cols-[2rem_1fr] gap-x-3" style={order(index + 2)}>
              <span
                aria-hidden="true"
                className="relative flex size-7 items-center justify-center rounded-full border border-brand-surface-foreground/30 text-xs font-semibold tabular-nums"
              >
                <span className="auth-phase-pulse absolute -inset-1 rounded-full border-2 border-brand-surface-accent opacity-0" style={order(index)} />
                {index + 1}
              </span>
              <p className="text-sm leading-snug">
                <span className="font-semibold">{t(`brand.phases.${phaseKey}.name`)}.</span>{" "}
                <span className="text-brand-surface-foreground/75">{t(`brand.phases.${phaseKey}.text`)}</span>
              </p>
            </li>
          ))}
        </ol>
      </div>
      <p className="auth-enter text-xs text-brand-surface-foreground/65" style={order(7)}>
        {t("brand.footer")}
      </p>
    </aside>
  );
}

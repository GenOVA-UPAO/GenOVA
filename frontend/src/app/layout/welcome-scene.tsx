import type { CSSProperties } from "react";
import { useTranslation } from "react-i18next";

import { BrandHalo } from "@/core/components/brand/brand-halo";
import { animationAt as at, MARK_TIMING, PEAK_RADIUS } from "@/core/components/brand/five-e-geometry";
import { FiveEMarkShapes } from "@/core/components/brand/five-e-mark-shapes";

import {
  LANDING,
  MARK_X,
  MARK_Y,
  SCENE_HEIGHT,
  SCENE_PEAK,
  SCENE_WIDTH,
  WELCOME_TIMING as T,
  WORDMARK_BASELINE,
  WORDMARK_X,
} from "./welcome-timing";

const px = (n: number) => `${String(n)}px`;

/**
 * Escena de la bienvenida, en un único SVG para que el punto naranja aterrice
 * justo donde empieza el logotipo:
 *   1. la marca 5E se construye hasta su cima naranja;
 *   2. la marca se retira y el punto salta en parábola al inicio del logotipo;
 *   3. «GenOVA» entra en barrido desde ese punto.
 */
export function WelcomeScene() {
  const { t } = useTranslation("shell");
  const jump = {
    ...at(T.jump),
    "--dx": px(LANDING[0] - SCENE_PEAK[0]),
    "--dy": px(LANDING[1] - SCENE_PEAK[1]),
    "--jump-ms": `${String(T.jumpDur)}ms`,
  } as CSSProperties;

  return (
    <svg
      viewBox={`0 0 ${String(SCENE_WIDTH)} ${String(SCENE_HEIGHT)}`}
      className="brand-mark w-[min(88vw,640px)] overflow-visible"
      aria-hidden="true"
      focusable="false"
    >
      <g className="welcome-mark-out" style={at(T.markOut)}>
        <g transform={`translate(${String(MARK_X)} ${String(MARK_Y)})`}>
          <FiveEMarkShapes withPeak={false} />
        </g>
        <BrandHalo at={SCENE_PEAK} start={MARK_TIMING.peak + 100} />
      </g>
      <text x={WORDMARK_X} y={WORDMARK_BASELINE} className="brand-wipe fill-current font-display text-[76px] font-semibold tracking-tight" style={at(T.wipe)}>
        {t("gen")}
        <tspan className="fill-brand-surface-accent">{t("ova")}</tspan>
      </text>
      <g className="welcome-jump-x" style={jump}>
        <g className="welcome-jump-y" style={jump}>
          <circle className="brand-mark__dot fill-brand-surface-accent" style={at(MARK_TIMING.peak)} cx={SCENE_PEAK[0]} cy={SCENE_PEAK[1]} r={PEAK_RADIUS} />
        </g>
      </g>
      <BrandHalo at={LANDING} start={T.jump + T.jumpDur - 50} />
    </svg>
  );
}

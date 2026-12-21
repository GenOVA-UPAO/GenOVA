// Geometría y tiempos de la marca animada de GenOVA: cinco barras (las fases del
// modelo 5E) que suben, una línea que las recorre y un punto naranja en la cima.

import type { CSSProperties } from "react";

export type Point = readonly [number, number];

export const BAR_WIDTH = 32;
const STEP = 52;
const HEIGHTS = [34, 52, 46, 78, 104] as const;

export const MARK_WIDTH = 248;
export const MARK_HEIGHT = 140;
export const MARK_BASE = 130;

export const MARK_BARS = HEIGHTS.map((h, i) => ({ x: 4 + i * STEP, h }));
export const MARK_POINTS: readonly Point[] = MARK_BARS.map(({ x, h }) => [x + BAR_WIDTH / 2, MARK_BASE - h - 14]);

const round = (n: number) => String(Math.round(n * 10) / 10);
const pair = ([x, y]: Point) => `${round(x)} ${round(y)}`;

/** Curva suave (Catmull-Rom → Bézier) que pasa por todos los puntos. */
export function smoothPath(pts: readonly Point[]): string {
  let d = `M${pair(pts[0])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const [p1, p2] = [pts[i], pts[i + 1]];
    const p3 = pts[i + 2] ?? p2;
    const c1: Point = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Point = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${pair(c1)} ${pair(c2)} ${pair(p2)}`;
  }
  return d;
}

export const MARK_LINE = smoothPath(MARK_POINTS);

/** Cima del gráfico: donde aparece el punto naranja. */
export const MARK_PEAK: Point = MARK_POINTS[MARK_POINTS.length - 1];
export const PEAK_RADIUS = 9;

/** Tiempos (ms) relativos al inicio de la marca. */
export const MARK_TIMING = { barStagger: 70, line: 250, lineDur: 800, peak: 1050 } as const;

/** `animation-delay` en línea; las animaciones viven en brand-motion.css. */
export function animationAt(ms: number): CSSProperties {
  return { animationDelay: `${String(Math.round(ms))}ms` };
}

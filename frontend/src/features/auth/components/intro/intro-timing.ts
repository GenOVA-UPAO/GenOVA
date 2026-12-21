// Guion de la intro (segundos desde que aparece): el docente escribe un tema, pulsa
// generar, salen las cinco fases 5E, se iluminan al generarse y se empaquetan en el
// OVA, que da paso al logotipo.

export const INTRO = {
  pillIn: 0.15,
  type: 0.45,
  typeDur: 0.8,
  press: 1.35,
  burst: 1.5,
  tileStagger: 0.07,
  glow: 1.95,
  glowStep: 0.1,
  converge: 2.55,
  mark: 2.7,
  sparkle: 3.05,
  word: 3.0,
  line: 3.25,
  tagline: 3.4,
  done: 4.3,
} as const;

/** Escenario de 480 px de ancho; en móvil se escala entero. */
export const STAGE = {
  /** Distancia entre fichas en la fila. */
  tileGap: 88,
  /** Desde dónde salen las fichas: el botón «generar» del campo de tema. */
  buttonX: 182,
} as const;

/** `times` (0–1) de unos keyframes a partir de instantes absolutos. */
export function keyTimes(start: number, moments: readonly number[]): { duration: number; times: number[] } {
  const end = moments[moments.length - 1];
  const duration = end - start;
  return { duration, times: moments.map((t) => (t - start) / duration) };
}

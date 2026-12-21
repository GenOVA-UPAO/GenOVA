// Escena y tiempos de la bienvenida al iniciar sesión (welcome-scene.tsx).

import { MARK_PEAK, type Point } from "@/core/components/brand/five-e-geometry";

export const SCENE_WIDTH = 640;
export const SCENE_HEIGHT = 200;
/** Posición de la marca: centrada sobre el logotipo, que ocupa su lugar al final. */
export const MARK_X = 196;
export const MARK_Y = 30;
/** Cima de la marca, en coordenadas de la escena. */
export const SCENE_PEAK: Point = [MARK_X + MARK_PEAK[0], MARK_Y + MARK_PEAK[1]];
/** Donde aterriza el punto: a la izquierda del logotipo, a media altura de sus letras. */
export const LANDING: Point = [180, 102];
/** Línea base del logotipo «GenOVA». */
export const WORDMARK_X = 210;
export const WORDMARK_BASELINE = 128;

/** Tiempos (ms) desde que aparece la bienvenida. */
export const WELCOME_TIMING = {
  markOut: 1400,
  jump: 1450,
  jumpDur: 650,
  wipe: 2000,
  greeting: 2350,
  done: 3100,
} as const;

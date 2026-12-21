// Curvas y muelles comunes de las animaciones de marca.

export const EASE_OUT = [0.23, 1, 0.32, 1] as const;
export const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;
/** Aparición con un pequeño rebote (fichas, chispa). */
export const SPRING_POP = { type: "spring", stiffness: 420, damping: 20 } as const;
/** Desplazamientos largos con algo de inercia. */
export const SPRING_SOFT = { type: "spring", stiffness: 170, damping: 22 } as const;

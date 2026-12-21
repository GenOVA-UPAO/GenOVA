import { type AnimationEvent, useCallback, useEffect, useRef, useState } from "react";

/** Margen por si el navegador no emite `animationend` (pestaña en segundo plano…). */
const EXIT_FALLBACK_MS = 900;

/**
 * Ciclo de vida de una animación a pantalla completa: dura `durationMs`, se salta
 * con cualquier tecla, clic o toque, y avisa con `onDone` cuando termina su salida.
 */
export function useBrandOverlay(durationMs: number, onDone: () => void) {
  const [leaving, setLeaving] = useState(false);
  const done = useRef(onDone);
  const finished = useRef(false);

  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    done.current();
  }, []);

  useEffect(() => {
    const leave = () => {
      setLeaving(true);
    };
    const timer = window.setTimeout(leave, durationMs);
    window.addEventListener("keydown", leave);
    window.addEventListener("pointerdown", leave);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", leave);
      window.removeEventListener("pointerdown", leave);
    };
  }, [durationMs]);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(finish, EXIT_FALLBACK_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [leaving, finish]);

  const onAnimationEnd = useCallback(
    (event: AnimationEvent<HTMLElement>) => {
      // Solo la salida del propio overlay, no las de sus hijos.
      if (leaving && event.target === event.currentTarget) finish();
    },
    [leaving, finish],
  );

  const leave = useCallback(() => {
    setLeaving(true);
  }, []);

  return { leaving, leave, onAnimationEnd };
}

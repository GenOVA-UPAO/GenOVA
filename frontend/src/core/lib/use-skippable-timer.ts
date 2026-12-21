import { useCallback, useEffect, useRef } from "react";

/**
 * Para animaciones a pantalla completa: llama a `onDone` una sola vez, cuando pasan
 * `durationMs` o antes, con cualquier tecla, clic o toque.
 */
export function useSkippableTimer(durationMs: number, onDone: () => void): () => void {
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
    const timer = window.setTimeout(finish, durationMs);
    window.addEventListener("keydown", finish);
    window.addEventListener("pointerdown", finish);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", finish);
      window.removeEventListener("pointerdown", finish);
    };
  }, [durationMs, finish]);

  return finish;
}

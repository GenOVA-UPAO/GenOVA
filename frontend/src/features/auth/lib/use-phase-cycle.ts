import { type RefObject, useEffect, useLayoutEffect, useState } from "react";

/** Recorre las fases por turnos mientras `enabled`; sin él, ninguna está activa. */
export function usePhaseCycle(count: number, enabled: boolean, stepMs = 1800): number | null {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % count);
    }, stepMs);
    return () => {
      window.clearInterval(timer);
    };
  }, [count, enabled, stepMs]);
  return enabled ? index : null;
}

export interface RowBox {
  top: number;
  height: number;
}

/** Posición y alto de cada hijo de la lista (para deslizar el resaltado hasta él). */
export function useRowBoxes(ref: RefObject<HTMLElement | null>): RowBox[] {
  const [boxes, setBoxes] = useState<RowBox[]>([]);
  useLayoutEffect(() => {
    const list = ref.current;
    if (!list) return;
    const measure = () => {
      setBoxes(Array.from(list.children, (row) => ({ top: (row as HTMLElement).offsetTop, height: (row as HTMLElement).offsetHeight })));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => {
      observer.disconnect();
    };
  }, [ref]);
  return boxes;
}

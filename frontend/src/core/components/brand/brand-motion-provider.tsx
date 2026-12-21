import { LazyMotion, MotionConfig } from "motion/react";
import type { ReactNode } from "react";

const loadFeatures = () => import("./motion-features").then((mod) => mod.default);

/**
 * Contexto de las animaciones de marca: motion con carga diferida (componentes `m`,
 * ~5 kB al render y el resto en un chunk aparte) y respeto a «reducir movimiento»
 * (sin transformaciones; solo opacidad).
 */
export function BrandMotionProvider({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

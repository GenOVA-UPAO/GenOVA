import { animationAt, PEAK_RADIUS, type Point } from "./five-e-geometry";

/** Anillo naranja que se expande y se desvanece: marca un momento (la cima, un aterrizaje…). */
export function BrandHalo({ at, start }: Readonly<{ at: Point; start: number }>) {
  return (
    <circle
      className="brand-mark__halo stroke-brand-surface-accent"
      style={animationAt(start)}
      cx={at[0]}
      cy={at[1]}
      r={PEAK_RADIUS}
      fill="none"
      strokeWidth={3}
    />
  );
}

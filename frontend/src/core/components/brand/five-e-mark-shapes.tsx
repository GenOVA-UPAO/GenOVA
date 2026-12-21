import { BrandHalo } from "./brand-halo";
import {
  animationAt,
  BAR_WIDTH,
  MARK_BARS,
  MARK_BASE,
  MARK_LINE,
  MARK_PEAK,
  MARK_POINTS,
  MARK_TIMING,
  MARK_WIDTH,
  PEAK_RADIUS,
} from "./five-e-geometry";

interface FiveEMarkShapesProps {
  /** Retraso (ms) de toda la secuencia. */
  start?: number;
  /** Sin el punto de la cima, para quien lo anima por su cuenta. */
  withPeak?: boolean;
}

/** Barras, línea y puntos de la marca, para usar dentro de un `<svg class="brand-mark">`. */
export function FiveEMarkShapes({ start = 0, withPeak = true }: Readonly<FiveEMarkShapesProps>) {
  const { barStagger, line, lineDur, peak } = MARK_TIMING;
  const dots = MARK_POINTS.slice(0, -1);
  return (
    <g>
      <line x1={0} x2={MARK_WIDTH} y1={MARK_BASE} y2={MARK_BASE} stroke="currentColor" strokeOpacity={0.25} strokeWidth={2} />
      {MARK_BARS.map(({ x, h }, i) => (
        <rect
          key={x}
          className="brand-mark__bar"
          style={animationAt(start + i * barStagger)}
          x={x}
          y={MARK_BASE - h}
          width={BAR_WIDTH}
          height={h}
          rx={9}
          fill="currentColor"
          fillOpacity={i === MARK_BARS.length - 1 ? 0.42 : 0.2}
        />
      ))}
      <path
        className="brand-mark__line"
        style={animationAt(start + line)}
        d={MARK_LINE}
        pathLength={1}
        fill="none"
        stroke="currentColor"
        strokeWidth={5}
        strokeLinecap="round"
      />
      {dots.map(([x, y], i) => (
        <circle
          key={x}
          className="brand-mark__dot"
          style={animationAt(start + line + (lineDur * (i + 0.5)) / MARK_POINTS.length)}
          cx={x}
          cy={y}
          r={5}
          fill="currentColor"
        />
      ))}
      {withPeak ? (
        <>
          <circle className="brand-mark__dot fill-brand-surface-accent" style={animationAt(start + peak)} cx={MARK_PEAK[0]} cy={MARK_PEAK[1]} r={PEAK_RADIUS} />
          <BrandHalo at={MARK_PEAK} start={start + peak + 100} />
        </>
      ) : null}
    </g>
  );
}

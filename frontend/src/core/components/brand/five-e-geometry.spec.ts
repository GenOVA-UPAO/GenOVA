import { describe, expect, it } from "vitest";

import { MARK_BASE, MARK_LINE, MARK_PEAK, MARK_POINTS, smoothPath } from "./five-e-geometry";

describe("five-e-geometry", () => {
  it("la curva empieza en el primer punto y acaba en el último", () => {
    const d = smoothPath([
      [0, 10],
      [10, 5],
      [20, 0],
    ]);
    expect(d.startsWith("M0 10")).toBe(true);
    expect(d.endsWith("20 0")).toBe(true);
    expect(d.match(/C/g)).toHaveLength(2);
  });

  it("la marca tiene cinco fases y la cima es la más alta", () => {
    expect(MARK_POINTS).toHaveLength(5);
    expect(MARK_PEAK).toEqual(MARK_POINTS[4]);
    for (const [, y] of MARK_POINTS) expect(y).toBeGreaterThanOrEqual(MARK_PEAK[1]);
    for (const [, y] of MARK_POINTS) expect(y).toBeLessThan(MARK_BASE);
    expect(MARK_LINE.match(/C/g)).toHaveLength(4);
  });
});

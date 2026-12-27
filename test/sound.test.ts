import { expect, test } from "bun:test";
import { komaSamples } from "../src/sound";

test("駒音: 音割れせず、すぐ立ち上がり、短く消える", () => {
  for (const rate of [44_100, 48_000]) {
    const w = komaSamples(rate);
    const peakAt = (from: number, to: number) => w.slice(from * rate, to * rate).reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    expect(w.every(Number.isFinite)).toBe(true);
    expect(peakAt(0, 1)).toBeCloseTo(0.6, 5);
    expect(peakAt(0, 0.01)).toBeCloseTo(0.6, 5);
    expect(peakAt(0.1, 1)).toBeLessThan(0.05);
    expect(Math.abs(w.at(-1)!)).toBe(0);
  }
});

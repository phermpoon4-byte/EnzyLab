import { test, expect } from "vitest";
import {
  defaults as p,
  kinetics,
  KM,
  advance,
  fresh,
  measure,
  absorbance,
} from "./model";
import { anova, regression, sd } from "../analysis/stats";
test("reference conditions and half saturation", () => {
  const { rate, vmax } = kinetics(p);
  expect(vmax).toBeCloseTo(2, 10);
  expect(Math.abs(rate(KM) - vmax / 2)).toBeLessThan(1e-6);
});
test.each([
  ["Competitive", 6, 2],
  ["Non-competitive", 2, 2 / 3],
  ["Uncompetitive", 2 / 3, 2 / 3],
] as const)("%s apparent constants", (mode, km, vmax) => {
  const k = kinetics({ ...p, mode, inhibitor: 2 });
  expect(k.km).toBeCloseTo(km, 10);
  expect(k.vmax).toBeCloseTo(vmax, 10);
});
test("exact and noisy standard fits", () => {
  const fit = regression(
    [0, 0.1, 0.2, 0.3].map((x) => ({ x, y: 10 * x + 0.08 })),
  )!;
  expect(fit.slope).toBeCloseTo(10, 10);
  expect(fit.intercept).toBeCloseTo(0.08, 10);
  expect(fit.r2).toBeCloseTo(1, 10);
  const noisy = regression([
    { x: 1, y: 2 },
    { x: 2, y: 3 },
    { x: 3, y: 5 },
  ])!;
  expect(noisy.slope).toBeCloseTo(1.5, 10);
  expect(noisy.r2).toBeCloseTo(27 / 28, 10);
  expect(
    regression([
      { x: 0, y: 1 },
      { x: 0, y: 2 },
    ]),
  ).toBeNull();
});
test("paired blank removes color and shared drift", () => {
  const sample = measure({ ...p, drift: true }, 0.05, 100);
  expect(sample.raw).toBeCloseTo(0.6, 10);
  expect(sample.od).toBeCloseTo(0.5, 10);
  expect(absorbance(0.05, 405, 2)).toBeCloseTo(1, 10);
  expect(measure({ ...p, subtract: false }, 0.05, 100).od).toBeCloseTo(
    0.58,
    10,
  );
});
test("thermal history is irreversible and integration independent of step size", () => {
  const hot = { ...p, temp: 60 };
  const a = advance(hot, fresh(hot), 100);
  expect(a.active).toBeCloseTo(Math.exp(-1), 10);
  expect(advance(p, a, 20).active).toBeLessThan(a.active);
  expect(advance(hot, advance(hot, fresh(hot), 30), 70).s).toBeCloseTo(a.s, 10);
  expect(kinetics({ ...p, ph: 5 }).ion).toBeCloseTo(
    kinetics({ ...p, ph: 9 }).ion,
    10,
  );
  expect(kinetics(hot).thermal).toBeGreaterThan(1);
});
test("sample SD and F distribution for two groups", () => {
  expect(sd([1, 2, 3])).toBe(1);
  const a = anova([
    [1, 2, 3],
    [4, 5, 6],
  ])!;
  expect(a.f).toBeCloseTo(13.5, 10);
  expect(a.p).toBeCloseTo(0.02131164, 7);
  expect(
    anova([
      [1, 1],
      [2, 2],
    ]),
  ).toBeNull();
});
test("non-positive time steps preserve the current sample", () => {
  const sample = advance(p, fresh(p), 15);
  expect(advance(p, sample, 0)).toBe(sample);
  expect(advance(p, sample, -1)).toBe(sample);
});
test("negligible thermal loss approaches integration with constant active enzyme", () => {
  const cold = { ...p, temp: -50 };
  const dt = 10;
  const k = kinetics(cold);
  expect(k.loss * dt).toBeLessThan(1e-12);
  const { s } = advance(cold, fresh(cold), dt);
  expect(p.substrate - s + k.km * Math.log(p.substrate / s)).toBeCloseTo(
    (k.vmax * dt) / 1000,
    13,
  );
});
test("off-band measurement keeps raw absorbance but suppresses unstable inverse rate", () => {
  const result = measure({ ...p, wavelength: 720 }, 0.05, 30);
  expect(result.averageRate).toBeNull();
  expect(result.raw).toBeCloseTo(p.background, 10);
  expect(measure(p, 0.05, 30).averageRate).toBeCloseTo(50 / 30, 10);
});

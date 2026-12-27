import { test, expect } from "vitest";
import {
  amylase,
  assaySeries,
  assaySummary,
  decayAt,
  decaySeries,
  acrospire,
  acrospireSeries,
} from "./ga3";
test.each([24, 48, 72] as const)(
  "increasing response with selective β removal at %i h",
  (hours) => {
    let previous = -1;
    for (const { dose } of assaySeries(true)) {
      const hot = amylase(dose, hours, true),
        raw = amylase(dose, hours, false);
      expect(hot.beta).toBe(0);
      expect(hot.alpha).toBe(raw.alpha);
      expect(hot.apparent).toBeGreaterThan(previous);
      expect(raw.apparent - hot.apparent).toBeCloseTo(raw.beta, 12);
      previous = hot.apparent;
    }
  },
);
test("72 h endpoints are T0 and T4, not the fifth grid point", () => {
  const hot = assaySummary(true),
    raw = assaySummary(false);
  expect(hot.baseline).toBe(34);
  expect(hot.peak).toBeCloseTo(34 + 372 / 2.34, 12);
  expect(raw.baseline).toBe(154);
  expect(raw.peak).toBeCloseTo(hot.peak + 131, 12);
  expect(raw.fold).toBeLessThan(hot.fold);
  expect(hot.betaPercent).toBe(0);
  expect(raw.betaPercent).toBeCloseTo(12000 / 154, 12);
});
test("first-order decay and heat destruction", () => {
  const start = decayAt(40, 0);
  expect(start.autoclavedMgL).toBe(3);
  expect(decayAt(40, start.halfLifePh5).ph5MgL).toBe(20);
  expect(decayAt(40, start.halfLifePh7).ph7MgL).toBe(20);
  const points = decaySeries(40);
  expect(points).toHaveLength(25);
  points.forEach((p, i) => {
    expect(p.hours).toBe(i * 4);
    expect(p.autoclavedMgL).toBeLessThan(0.1 * p.ph7MgL);
    expect(p.ph5MgL).toBeGreaterThanOrEqual(p.ph7MgL);
    if (i) expect(p.ph5MgL).toBeLessThan(points[i - 1].ph5MgL);
  });
});
test.each([
  [0, 30],
  [0.75, 50],
  [2, 70],
])("acrospire inflection dose %d, K %i", (dose, k) => {
  const model = acrospire(dose, k),
    peak = model.at(model.inflection);
  expect(model.at(0).length).toBe(2);
  expect(peak.length).toBeCloseTo(k / 2, 12);
  expect(peak.rate).toBeCloseTo(model.maxRate, 12);
  expect(model.at(model.inflection + 1).rate).toBeLessThan(peak.rate);
  expect(model.at(model.inflection - 1).rate).toBeLessThan(peak.rate);
  const series = acrospireSeries(dose, k);
  expect(series).toHaveLength(33);
  series.forEach((p, i) => {
    expect(p.hours).toBe(3 * i);
    expect(p.length).toBeGreaterThanOrEqual(p.controlLength);
    if (i) expect(p.length).toBeGreaterThan(series[i - 1].length);
  });
});

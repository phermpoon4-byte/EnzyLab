import { expect, test } from "vitest";
import { advance, preset, fresh, snapshot, kinetics } from "./model";
import {
  growth,
  growthRate,
  growthStudy,
  sprayPlan,
  stability,
} from "./malting";
test.each([
  [200, 4, 90],
  [150, 3, 75],
  [900, 10, 98],
])(
  "matched solvent including T0 with %i g × %i at %i%% purity",
  (grams, n, purity) => {
    const s = sprayPlan(grams, n, purity);
    expect(s.groups.map((g) => g.mgL)).toEqual([0, 5, 10, 20, 40]);
    expect((s.powderMg * purity) / 100).toBeCloseTo(s.volumeA, 10);
    expect(s.volumeB).toBeGreaterThanOrEqual(s.requiredB);
    for (const g of s.groups) {
      const pure =
        ((((g.stockB * s.transferA) / s.volumeB) * s.ethanolA) / s.volumeA +
          g.supplementUL / 1000) *
        0.95;
      expect((pure * 100) / s.volume).toBeCloseTo(0.08, 12);
      expect(g.water + g.stockB + g.supplementUL / 1000).toBeCloseTo(
        s.volume,
        10,
      );
      expect(g.stockB * 0.1).toBeCloseTo((g.dose * grams * n) / 1000, 12);
    }
    expect(s.groups[4].supplementUL).toBeCloseTo(0, 10);
  },
);
test("COA and solvent correction", () => {
  const s = sprayPlan(200, 4, 90);
  expect(s.groups[0].supplementUL).toBeCloseTo(33.684210526, 8);
  expect(s.requiredB).toBe(30);
  expect(() => sprayPlan(200, 1, 0)).toThrow();
});
test.each(["iodine", "dns"] as const)(
  "%s detects native beta independently of induction",
  (assay) => {
    const p = preset(assay);
    const endpoint = (inactivateBeta: boolean) => {
      const q = { ...p, inactivateBeta };
      return snapshot(q, advance(q, fresh(q), 30));
    };
    const heated = endpoint(true),
      native = endpoint(false);
    expect(heated.betaRate).toBe(0);
    expect(native.betaRate).toBeGreaterThan(0);
    expect(kinetics({ ...native, ga3: 0 }).betaVmax).toBe(
      kinetics(native).betaVmax,
    );
    expect(kinetics(heated).alphaVmax).toBeCloseTo(
      2 * kinetics({ ...heated, ga3: 0 }).alphaVmax,
    );
    expect(native.product).toBeGreaterThan(heated.product);
    expect(native.averageRate).toBeCloseTo((native.product * 1000) / 30, 10);
    expect(Math.sign(heated.od - native.od)).toBe(assay === "iodine" ? 1 : -1);
  },
);
test("growth solution, induction and GA3 decay", () => {
  expect(growth(0, 0.1)).toBe(1);
  expect(growth(1000, 0.1)).toBeCloseTo(80);
  expect(growthRate(40)).toBeGreaterThan(growthRate(0));
  expect(growthStudy(40)[30].length).toBeGreaterThan(growthStudy(0)[30].length);
  expect(stability(0.032, 0).halfLife).toBeCloseTo(21.66, 2);
  expect(stability(0.016, 20).remaining ** 2).toBeCloseTo(
    stability(0.032, 20).remaining,
    12,
  );
});

import { test, expect } from "vitest";
import { runProtocol, treatments, csv } from "./records";
import { defaults } from "../science/model";
test("series, controls, replicates and exported values", () => {
  const rows = runProtocol(
    { ...defaults, mode: "Competitive", inhibitor: 3 },
    { groups: [...treatments], replicates: 3, seconds: 60, factor: 2 },
  );
  expect(rows).toHaveLength(24);
  expect(rows[12].substrate).toBe(0.3125);
  expect(rows[15].rate).toBeGreaterThan(rows[0].rate);
  expect(rows[18].product).toBe(0);
  expect(rows[21].substrate).toBe(0);
  expect(rows[21].od).toBeCloseTo(0);
  expect(csv(rows).split("\r\n")).toHaveLength(25);
});
test("CSV quotes commas, embedded quotes and CRLF without losing data", () => {
  const [row] = runProtocol(defaults, {
    groups: ["Positive control"],
    replicates: 1,
    seconds: 10,
    factor: 2,
  });
  row.batch = 'run, "A"\r\nsecond line';
  expect(csv([row])).toContain('"run, ""A""\r\nsecond line"');
});

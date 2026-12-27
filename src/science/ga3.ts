// Malting experiments use mg GA₃/kg grain, hours and U/g dry malt.
// These supplied response curves are independent of the optical bench.
export const doseGrid = [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;
const response = {
  24: { baseline: 7.5, gain: 42.5, km: 0.45, native: 104, slope: 4.5 },
  48: { baseline: 19, gain: 114, km: 0.38, native: 114, slope: 5 },
  72: { baseline: 34, gain: 186, km: 0.34, native: 120, slope: 5.5 },
};
export function amylase(
  dose: number,
  hours: keyof typeof response,
  heated: boolean,
) {
  const { baseline, gain, km, native, slope } = response[hours];
  const alpha = baseline + (gain * dose) / (km + dose);
  const beta = heated ? 0 : native + slope * dose;
  return { alpha, beta, apparent: alpha + beta };
}
export function assaySeries(heated: boolean) {
  return doseGrid.map((dose) => ({
    dose,
    h24: amylase(dose, 24, heated).apparent,
    h48: amylase(dose, 48, heated).apparent,
    h72: amylase(dose, 72, heated).apparent,
  }));
}
export function assaySummary(heated: boolean) {
  const t0 = amylase(0, 72, heated),
    t4 = amylase(2, 72, heated);
  return {
    baseline: t0.apparent,
    peak: t4.apparent,
    fold: t4.apparent / t0.apparent,
    betaPercent: (100 * t0.beta) / t0.apparent,
  };
}
export const K_PH5 = 0.016,
  K_PH7 = 0.032;
export function decayAt(c0: number, hours: number) {
  const ph7MgL = c0 * Math.exp(-K_PH7 * hours);
  return {
    hours,
    ph5MgL: c0 * Math.exp(-K_PH5 * hours),
    ph7MgL,
    autoclavedMgL: 0.075 * ph7MgL,
    halfLifePh5: Math.LN2 / K_PH5,
    halfLifePh7: Math.LN2 / K_PH7,
  };
}
export const decaySeries = (c0: number) =>
  Array.from({ length: 25 }, (_, i) => decayAt(c0, 4 * i));
export const L0 = 2,
  R0 = 0.062;
export function acrospire(dose: number, capacity: number) {
  const r = R0 + (0.088 * dose) / (0.4 + dose);
  const ratio = (capacity - L0) / L0;
  return {
    r,
    inflection: Math.log(ratio) / r,
    maxRate: (r * capacity) / 4,
    at(hours: number) {
      const length = capacity / (1 + ratio * Math.exp(-r * hours));
      return { length, rate: r * length * (1 - length / capacity) };
    },
  };
}
export function acrospireSeries(dose: number, capacity: number) {
  const treated = acrospire(dose, capacity),
    control = acrospire(0, capacity);
  return Array.from({ length: 33 }, (_, i) => {
    const hours = 3 * i,
      a = treated.at(hours),
      b = control.at(hours);
    return {
      hours,
      length: a.length,
      rate: a.rate,
      controlLength: b.length,
      controlRate: b.rate,
    };
  });
}

import { induction } from "./malting";
export const assays = {
  iodine: { peak: 580, extinction: 0.2, ph: 5.3, calcium: 20 },
  dns: { peak: 540, extinction: 6, ph: 5.3, calcium: 0 },
  classic: { peak: 405, extinction: 10, ph: 7, calcium: 0 },
} as const;
export type Assay = keyof typeof assays;
export const modes = [
  "None",
  "Competitive",
  "Non-competitive",
  "Uncompetitive",
] as const;
export interface Settings {
  assay: Assay;
  ga3: number;
  inactivateBeta: boolean;
  substrate: number;
  enzyme: number;
  temp: number;
  ph: number;
  mode: (typeof modes)[number];
  inhibitor: number;
  wavelength: number;
  background: number;
  noise: boolean;
  drift: boolean;
  subtract: boolean;
}
export const defaults: Settings = {
  assay: "classic",
  ga3: 0,
  inactivateBeta: false,
  substrate: 5,
  enzyme: 1,
  temp: 37,
  ph: 7,
  mode: "None",
  inhibitor: 0,
  wavelength: 405,
  background: 0.08,
  noise: false,
  drift: false,
  subtract: true,
};
export function preset(assay: Assay): Settings {
  const a = assays[assay];
  return {
    ...defaults,
    assay,
    ph: a.ph,
    wavelength: a.peak,
    ga3: assay === "classic" ? 0 : 10,
    inactivateBeta: assay !== "classic",
  };
}
export const KM = 2,
  KI = 1,
  KCAT = 2,
  R = 8.314,
  REF = 310.15,
  PKA1 = 6,
  PKA2 = 8;
export function kinetics(p: Settings, active = 1) {
  const temp = p.temp + 273.15;
  const thermal = Math.exp((42000 / R) * (1 / REF - 1 / temp));
  const shift = assays[p.assay].ph - 7;
  const ion =
    (1 + 2 * 10 ** ((PKA1 - PKA2) / 2)) /
    (1 + 10 ** (PKA1 + shift - p.ph) + 10 ** (p.ph - PKA2 - shift));
  const loss = 0.01 * Math.exp((220000 / R) * (1 / 333.15 - 1 / temp));
  const q = 1 + p.inhibitor / KI;
  const alpha =
    p.mode === "Competitive" || p.mode === "Non-competitive" ? q : 1;
  const prime =
    p.mode === "Uncompetitive" || p.mode === "Non-competitive" ? q : 1;
  const km = (KM * alpha) / prime;
  const cereal = p.assay !== "classic";
  const extract = p.enzyme * thermal * ion * active;
  const alphaVmax = (KCAT * extract * (cereal ? induction(p.ga3) : 1)) / prime;
  // Lumped parallel fluxes share the same apparent Km and thermal loss.
  const betaVmax = cereal && !p.inactivateBeta ? 0.5 * extract : 0;
  const vmax = alphaVmax + betaVmax;
  return {
    km,
    vmax,
    alphaVmax,
    betaVmax,
    loss,
    ion,
    thermal,
    rate: (s: number) => (vmax * s) / (km + s),
  };
}
export const fresh = (p: Settings) => ({
  seconds: 0,
  s: p.substrate,
  active: 1,
});
export type Sample = ReturnType<typeof fresh>;
export function advance(p: Settings, sample: Sample, dt: number): Sample {
  if (dt <= 0) return sample;
  const { km, vmax, loss } = kinetics(p, sample.active);
  const { s, seconds, active } = sample;
  const exposure =
    Math.abs(dt * loss) < 1e-12 ? dt : -Math.expm1(-dt * loss) / loss;
  const dose = (vmax / 1000) * exposure;
  // Solve in log(Sold/Snew) to avoid cancellation near complete depletion.
  let lo = 0,
    hi = dose / km;
  for (let i = 0; i < 52; i++) {
    const x = (lo + hi) / 2;
    if (-s * Math.expm1(-x) + km * x < dose) lo = x;
    else hi = x;
  }
  return {
    s: s * Math.exp(-(lo + hi) / 2),
    seconds: seconds + dt,
    active: active * Math.exp(-loss * dt),
  };
}
export function epsilon(nm: number, assay: Assay = "classic") {
  const a = assays[assay];
  return a.extinction * Math.exp(-0.5 * ((nm - a.peak) / 42) ** 2);
}
export const absorbance = (
  concentration: number,
  nm: number,
  length = 1,
  assay: Assay = "classic",
) => epsilon(nm, assay) * length * concentration;
function gaussian() {
  return (
    Math.sqrt(-2 * Math.log(1 - Math.random())) *
    Math.cos(2 * Math.PI * Math.random())
  );
}
type OpticalSettings = Pick<
  Settings,
  | "assay"
  | "substrate"
  | "wavelength"
  | "background"
  | "noise"
  | "drift"
  | "subtract"
>;
export function measure(p: OpticalSettings, analyte: number, seconds: number) {
  const offset = p.background + (p.drift ? 0.0002 * seconds : 0);
  const error = () => (p.noise ? 0.004 * gaussian() : 0);
  const blank = offset + error();
  const raw = absorbance(analyte, p.wavelength, 1, p.assay) + offset + error();
  const od = raw - (p.subtract ? blank : 0);
  const coefficient = epsilon(p.wavelength, p.assay);
  if (seconds <= 0 || coefficient < 1e-6)
    return { raw, blank, od, averageRate: null };
  const concentration = od / coefficient;
  const converted =
    p.assay === "iodine" ? p.substrate - concentration : concentration;
  return {
    raw,
    blank,
    od,
    averageRate: (converted * 1000) / seconds,
  };
}
export function observe(
  p: OpticalSettings,
  sample: Pick<Sample, "s" | "seconds">,
) {
  const product = p.substrate - sample.s;
  const analyte = p.assay === "iodine" ? sample.s : product;
  return { product, analyte, ...measure(p, analyte, sample.seconds) };
}
export function snapshot(
  p: Settings,
  sample: Sample,
  optics = observe(p, sample),
) {
  const { km, vmax, rate, alphaVmax, betaVmax } = kinetics(p, sample.active);
  return {
    ...p,
    ...sample,
    ...optics,
    calcium: assays[p.assay].calcium,
    alphaRate: (alphaVmax * sample.s) / (km + sample.s),
    betaRate: (betaVmax * sample.s) / (km + sample.s),
    km,
    vmax,
    rate: rate(sample.s),
  };
}

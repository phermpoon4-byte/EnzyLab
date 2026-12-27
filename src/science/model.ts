export const modes = [
  "None",
  "Competitive",
  "Non-competitive",
  "Uncompetitive",
] as const;
export interface Settings {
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
  const ion =
    (1 + 2 * 10 ** ((PKA1 - PKA2) / 2)) /
    (1 + 10 ** (PKA1 - p.ph) + 10 ** (p.ph - PKA2));
  const loss = 0.01 * Math.exp((220000 / R) * (1 / 333.15 - 1 / temp));
  const q = 1 + p.inhibitor / KI;
  const alpha =
    p.mode === "Competitive" || p.mode === "Non-competitive" ? q : 1;
  const prime =
    p.mode === "Uncompetitive" || p.mode === "Non-competitive" ? q : 1;
  const km = (KM * alpha) / prime;
  const vmax = (KCAT * p.enzyme * thermal * ion * active) / prime;
  return {
    km,
    vmax,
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
  const { km, vmax, loss } = kinetics(p, sample.active);
  const { s, seconds, active } = sample;
  const dose = ((vmax / 1000) * -Math.expm1(-dt * loss)) / loss;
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
export const epsilon = (nm: number) =>
  10 * Math.exp(-0.5 * ((nm - 405) / 42) ** 2);
export const absorbance = (concentration: number, nm: number, length = 1) =>
  epsilon(nm) * length * concentration;
function gaussian() {
  return (
    Math.sqrt(-2 * Math.log(1 - Math.random())) *
    Math.cos(2 * Math.PI * Math.random())
  );
}
export function measure(p: Settings, product: number, seconds: number) {
  const offset = p.background + (p.drift ? 0.0002 * seconds : 0);
  const error = () => (p.noise ? 0.004 * gaussian() : 0);
  const blank = offset + error();
  const raw = absorbance(product, p.wavelength) + offset + error();
  const od = raw - (p.subtract ? blank : 0);
  return {
    raw,
    blank,
    od,
    averageRate:
      seconds > 0 ? (od * 1000) / (epsilon(p.wavelength) * seconds) : null,
  };
}
export function snapshot(p: Settings, sample: Sample) {
  const product = p.substrate - sample.s;
  const { km, vmax, rate } = kinetics(p, sample.active);
  return {
    ...p,
    ...sample,
    product,
    km,
    vmax,
    rate: rate(sample.s),
    ...measure(p, product, sample.seconds),
  };
}

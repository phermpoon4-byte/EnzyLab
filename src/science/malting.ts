// Concentrations of GA₃ are active ingredient, not powder. Volumes in mL
// except for additions explicitly marked µL. Ethanol fractions are v/v.
export const doses = [0, 0.25, 0.5, 1, 2] as const;
export const sprayRatio = 10 / 200;
export const ga3MolarMass = 346.38;
export const targetEthanol = 0.0008;
export const ga3Levels = doses.map((dose) => dose / sprayRatio);
export function sprayPlan(grams: number, replicates: number, purity: number) {
  if (
    ![grams, replicates, purity].every(Number.isFinite) ||
    grams <= 0 ||
    !Number.isInteger(replicates) ||
    replicates < 1 ||
    purity <= 0 ||
    purity > 100
  )
    throw new RangeError("Invalid spray inputs");
  const perRep = grams * sprayRatio;
  const volume = perRep * replicates;
  // Stock B supplies all solvent at the highest dose.
  const aFraction = (targetEthanol * 1000) / ga3Levels[4];
  const bFraction = aFraction / 10;
  const groups = doses.map((dose, i) => {
    const mgL = ga3Levels[i];
    const stockB = (volume * mgL) / 100;
    const supplementUL = Math.max(
      0,
      ((volume * targetEthanol - stockB * bFraction) * 1000) / 0.95,
    );
    const water = volume - stockB - supplementUL / 1000;
    return {
      dose,
      mgL,
      micromolar: (mgL * 1000) / ga3MolarMass,
      stockB,
      supplementUL,
      water,
      ethanolPercent:
        (100 * (stockB * bFraction + (supplementUL * 0.95) / 1000)) / volume,
    };
  });
  const requiredB = groups.reduce((s, g) => s + g.stockB, 0);
  const volumeB = 100 * Math.ceil(requiredB / 100);
  const volumeA = 100 * Math.ceil(volumeB / 1000);
  return {
    groups,
    perRep,
    volume,
    requiredB,
    volumeA,
    volumeB,
    powderMg: (volumeA * 100) / purity,
    ethanolA: (volumeA * aFraction) / 0.95,
    transferA: volumeB / 10,
  };
}
export const stability = (k: number, hours: number) => ({
  remaining: Math.exp(-k * hours),
  halfLife: Math.log(2) / k,
});

// Illustrative saturating induction anchored to the supplied Riceberry ratio at 10 mg/L.
export const induction = (ga3: number) => 1 + (2 * ga3) / (10 + ga3);
export const growthRate = (ga3: number) => 0.045 + (0.035 * ga3) / (10 + ga3);
export const growth = (hours: number, r: number, initial = 1, capacity = 80) =>
  capacity / (1 + (capacity / initial - 1) * Math.exp(-r * hours));
export const units = 120,
  seeds = 5;
export function growthStudy(ga3: number) {
  const r = growthRate(ga3);
  // Fixed unit and seed variation keeps repeated slider comparisons paired.
  return Array.from({ length: 61 }, (_, step) => {
    const hours = step * 2;
    let total = 0;
    for (let u = 0; u < units; u++) {
      const factor = 1 + 0.1 * ((2 * u) / (units - 1) - 1);
      for (let j = 0; j < seeds; j++)
        total += growth(hours, r * factor, 1 + (j - 2) * 0.1);
    }
    return { hours, length: total / (units * seeds) };
  });
}

import stats from "jstat";
export const sum = (xs: number[]) => xs.reduce((a, x) => a + x, 0);
export const mean = (xs: number[]) => sum(xs) / xs.length;
const ss = (xs: number[], m = mean(xs)) => sum(xs.map((x) => (x - m) ** 2));
export const sd = (xs: number[]) =>
  xs.length < 2 ? null : Math.sqrt(ss(xs) / (xs.length - 1));
export function regression(points: { x: number; y: number }[]) {
  const xs = points.map((p) => p.x),
    ys = points.map((p) => p.y);
  const mx = mean(xs),
    my = mean(ys);
  if (points.length < 2 || !ss(xs)) return null;
  const slope = sum(points.map(({ x, y }) => (x - mx) * (y - my))) / ss(xs);
  const intercept = my - slope * mx;
  const residual = sum(
    points.map(({ x, y }) => (y - intercept - slope * x) ** 2),
  );
  return { slope, intercept, r2: ss(ys) ? 1 - residual / ss(ys) : null };
}
export function anova(groups: number[][]) {
  const df1 = groups.length - 1,
    all = groups.flat(),
    df2 = all.length - groups.length;
  if (df1 <= 0 || df2 <= 0 || groups.some((g) => !g.length)) return null;
  const within = sum(groups.map((g) => ss(g)));
  if (within < 1e-24) return null;
  const between = sum(groups.map((g) => g.length * (mean(g) - mean(all)) ** 2));
  const f = between / df1 / (within / df2);
  return { df1, df2, f, p: f === 0 ? 1 : stats.centralF.cdf(1 / f, df2, df1) };
}

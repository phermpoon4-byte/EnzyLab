declare module "jstat" {
  const stats: {
    centralF: { cdf(x: number, df1: number, df2: number): number };
  };
  export default stats;
}

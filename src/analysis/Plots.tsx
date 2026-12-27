import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Scatter,
} from "recharts";
import { useId, useMemo } from "react";
import {
  Expand,
  ChartSpline,
  ChartNoAxesCombined,
  ChartScatter,
} from "lucide-react";
import { kinetics, measure, type Settings } from "../science/model";
import { regression } from "./stats";
import type { Reading } from "./records";
import { useText, Formula } from "../ui";

export function format(n: number) {
  if (n === 0) return "0";
  return Math.abs(n) < 0.001 || Math.abs(n) >= 10000
    ? n.toExponential(1)
    : String(+n.toPrecision(4));
}
type Point = { x: number; y: number };
function Plot({
  points,
  markers,
  color,
  xlabel,
  ylabel,
  dot,
  area = false,
  max,
  asymptote,
}: {
  points: Point[];
  markers?: Point[];
  color: string;
  xlabel: string;
  ylabel: string;
  dot?: Point;
  area?: boolean;
  max: number;
  asymptote?: number;
}) {
  const id = useId().replaceAll(":", "");
  const axes = {
    axisLine: { stroke: "#cdd7e7" },
    tickLine: false,
    tick: { fontSize: 11, fill: "#697994" },
    tickMargin: 8,
    tickFormatter: format,
  };
  const label = { fontSize: 12, fill: "#50607b", fontWeight: 500 };
  return (
    <div className="plot">
      <ResponsiveContainer
        width="100%"
        height="100%"
        minWidth={20}
        minHeight={20}
      >
        <ComposedChart
          data={points}
          margin={{ left: 3, top: 10, right: 21, bottom: 6 }}
        >
          <defs>
            <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity=".19" />
              <stop offset="100%" stopColor={color} stopOpacity=".012" />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--grid)" strokeDasharray="4 4" />
          <XAxis
            {...axes}
            type="number"
            dataKey="x"
            domain={[0, max]}
            ticks={Array.from({ length: 6 }, (_, i) => (max * i) / 5)}
            height={52}
            label={{ ...label, value: xlabel, position: "insideBottom" }}
          />
          <YAxis
            {...axes}
            type="number"
            width={57}
            domain={area ? [0, asymptote || 1] : ["auto", "auto"]}
            tickCount={5}
            label={{
              ...label,
              value: ylabel,
              angle: -90,
              position: "insideLeft",
              textAnchor: "middle",
            }}
          />
          <Tooltip
            labelFormatter={(n) => xlabel + " = " + format(Number(n))}
            formatter={(v) => [format(Number(v)), ylabel]}
            contentStyle={{ borderRadius: 12, fontSize: 12 }}
          />
          {asymptote !== undefined && asymptote > 0 && (
            <ReferenceLine
              y={asymptote}
              stroke={color}
              strokeOpacity={0.6}
              strokeDasharray="6 4"
              label={{
                value: "Vmax",
                fill: color,
                fontSize: 11,
                position: "insideTopRight",
              }}
            />
          )}
          {area ? (
            <Area
              type="monotone"
              dataKey="y"
              stroke={color}
              strokeWidth={3}
              isAnimationActive={false}
              fill={"url(#" + id + ")"}
            />
          ) : (
            <Line
              dataKey="y"
              stroke={color}
              strokeWidth={2.8}
              dot={false}
              isAnimationActive={false}
            />
          )}
          {markers && (
            <Scatter
              data={markers}
              fill={color}
              dataKey="y"
              stroke="#fff"
              strokeWidth={1.6}
              isAnimationActive={false}
            />
          )}
          {dot && (
            <ReferenceLine
              segment={[{ x: dot.x, y: 0 }, dot]}
              stroke={color}
              strokeDasharray="4 4"
              strokeOpacity={0.65}
            />
          )}
          {dot && (
            <ReferenceDot
              {...dot}
              r={9}
              fillOpacity={0.17}
              fill={color}
              stroke="none"
            />
          )}
          {dot && (
            <ReferenceDot
              {...dot}
              r={5.5}
              fill={color}
              stroke="#fff"
              strokeWidth={2}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
export function KineticPlot({
  data: d,
  inverse = false,
  expand,
}: {
  data: Reading;
  inverse?: boolean;
  expand?: () => void;
}) {
  const t = useText(),
    k = kinetics(d, d.active);
  const title = inverse
    ? t("Lineweaver–Burk", "ไลน์วีเวอร์–เบิร์ก")
    : t("Michaelis–Menten", "ไมเคลิส–เมนเทน");
  const color = inverse ? "var(--purple)" : "var(--blue)";
  const max = inverse ? 2 : 10;
  const valid = !inverse || k.vmax > 1e-12;
  const points = valid
    ? Array.from({ length: 101 }, (_, i) => {
        const x = (i * max) / 100;
        return { x, y: inverse ? (1 + k.km * x) / k.vmax : k.rate(x) };
      })
    : [];
  const markers =
    inverse && valid
      ? [0.5, 1, 2, 5, 10].map((s) => ({ x: 1 / s, y: 1 / k.rate(s) }))
      : undefined;
  return (
    <section className="card chart">
      <div className="row">
        <h2>
          <span style={{ color }}>
            {inverse ? <ChartNoAxesCombined /> : <ChartSpline />}
          </span>
          {title}
        </h2>
        {expand && (
          <button
            className="icon"
            aria-label={t("Expand", "ขยาย") + " " + title}
            onClick={expand}
          >
            <Expand size={17} />
          </button>
        )}
      </div>
      {valid ? (
        <Plot
          points={points}
          markers={markers}
          area={!inverse}
          dot={inverse ? undefined : { x: d.s, y: d.rate }}
          asymptote={inverse ? undefined : k.vmax}
          max={max}
          color={color}
          xlabel={inverse ? "1 / [S] (mM⁻¹)" : "[S] (mM)"}
          ylabel={inverse ? "1 / v (s/µM)" : "v (µM/s)"}
        />
      ) : (
        <p className="plot">
          {t("Undefined at zero activity", "ไม่มีค่าเมื่อกิจกรรมเป็นศูนย์")}
        </p>
      )}
      {!expand && (
        <>
          <Formula
            tex={
              inverse
                ? "\\dfrac{1}{v}=\\dfrac{K_m}{V_{max}}\\dfrac{1}{[S]}+\\dfrac{1}{V_{max}}"
                : "v=\\dfrac{V_{max}[S]}{K_m+[S]}"
            }
          />
          <p>
            {t("Model at current activity", "แบบจำลองตามกิจกรรมปัจจุบัน")} · Kₘ ={" "}
            {format(k.km)} mM · Vₘₐₓ = {format(k.vmax)} µM/s
          </p>
        </>
      )}
    </section>
  );
}
export function Standard({ p, seconds }: { p: Settings; seconds: number }) {
  const t = useText();
  const { wavelength, subtract, noise, drift, background } = p;
  const driftTime = drift ? seconds : 0;
  const starch = p.assay === "iodine",
    max = starch ? 10 : 0.1;
  const points = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        x: (i * max) / 5,
        y: measure(p, (i * max) / 5, driftTime).od,
      })),
    [p.assay, wavelength, subtract, noise, drift, background, driftTime],
  );
  const fit = regression(points)!;
  return (
    <section className="card chart">
      <h2>
        <ChartScatter color="var(--jade)" />
        {t("Standard Curve", "กราฟมาตรฐาน")} · {wavelength} nm
      </h2>
      <Plot
        points={[0, max].map((x) => ({ x, y: x * fit.slope + fit.intercept }))}
        markers={points}
        max={max}
        color="var(--jade)"
        xlabel={
          starch
            ? t("Starch (mM)", "แป้ง (mM)")
            : t("Product (mM)", "ผลิตภัณฑ์ (mM)")
        }
        ylabel="A (AU)"
      />
      <Formula
        tex={
          "A=" +
          format(fit.slope) +
          "c" +
          (fit.intercept < 0 ? " - " : " + ") +
          format(Math.abs(fit.intercept)) +
          "\\quad R^2=" +
          (fit.r2 === null ? "\\text{N/A}" : fit.r2.toFixed(5))
        }
      />
      <p>
        {starch
          ? t("Six starch standards", "แป้งมาตรฐาน 6 ระดับ")
          : t("Six product standards", "สารมาตรฐาน 6 ระดับ")}{" "}
        · {t("Path length", "ระยะทางแสง")} 1 cm
      </p>
    </section>
  );
}

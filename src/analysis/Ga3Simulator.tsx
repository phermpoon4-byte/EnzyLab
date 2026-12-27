import { useState, type ReactNode } from "react";
import {
  FlaskConical,
  Hourglass,
  Sprout,
  TriangleAlert,
  ShieldCheck,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  acrospire,
  acrospireSeries,
  assaySeries,
  assaySummary,
  decayAt,
  decaySeries,
} from "../science/ga3";
import { Formula, Slider, Toggle, useText } from "../ui";

function Metrics({ values }: { values: [string, string][] }) {
  return (
    <dl className="metrics">
      {values.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
type Series = [key: string, label: string, color: string];
function Graph({
  data,
  dose = false,
  unit,
  series,
  children,
}: {
  data: object[];
  dose?: boolean;
  unit: string;
  series: Series[];
  children?: ReactNode;
}) {
  const t = useText();
  const x = dose
    ? t("GA₃ dose (mg/kg)", "ปริมาณ GA₃ (mg/kg)")
    : t("Time (h)", "เวลา (h)");
  const axes = {
    axisLine: false,
    tickLine: false,
    tick: { fontSize: 12, fill: "var(--axis)" },
    tickMargin: 8,
  };
  return (
    <div className="sim-chart">
      <b>{unit}</b>
      <div className="plot">
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={20}
          minHeight={20}
        >
          <LineChart
            data={data}
            margin={{ left: 0, right: 16, top: 12, bottom: 0 }}
          >
            <CartesianGrid stroke="var(--grid)" strokeDasharray="4 4" />
            <XAxis
              {...axes}
              type="number"
              dataKey={dose ? "dose" : "hours"}
              domain={[0, dose ? 2 : 96]}
              ticks={dose ? [0, 0.5, 1, 1.5, 2] : [0, 24, 48, 72, 96]}
              height={60}
              label={{
                value: x,
                position: "insideBottom",
                offset: 8,
                fill: "var(--axis)",
                fontSize: 13,
              }}
            />
            <YAxis {...axes} width={44} domain={[0, "auto"]} />
            <Tooltip
              labelFormatter={(v) => x + " = " + v}
              formatter={(v) => Number(v).toFixed(2)}
              contentStyle={{ fontSize: 13, borderRadius: 12 }}
            />
            <Legend iconType="plainline" wrapperStyle={{ fontSize: 13 }} />
            {children}
            {series.map(([key, name, stroke], i) => (
              <Line
                key={key}
                dataKey={key}
                name={name}
                stroke={stroke}
                type="monotone"
                strokeWidth={2.6}
                strokeDasharray={i === 1 ? "7 3" : undefined}
                dot={dose ? { r: 3 } : false}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
const blue = "var(--blue)",
  green = "var(--jade)",
  amber = "var(--amber)";
function Assay() {
  const t = useText(),
    [heated, heat] = useState(true);
  const summary = assaySummary(heated);
  return (
    <section className="card simulator">
      <div className="stack">
        <h2>
          <FlaskConical />
          {t("Virtual α-amylase assay", "จำลองการวัดแอลฟาอะไมเลส")}
        </h2>
        <Toggle
          label={
            t("Heat pretreatment", "ปรับสภาพด้วยความร้อน") +
            " · 70 °C / 15 min + 2 mM CaCl₂"
          }
          value={heated}
          change={heat}
        />
        {heated ? (
          <p className="verified" role="status">
            <ShieldCheck />
            {t(
              "β-amylase removed. The model reports α-amylase alone.",
              "กำจัดบีตาอะไมเลสแล้ว แบบจำลองรายงานเฉพาะกิจกรรมแอลฟาอะไมเลส",
            )}
          </p>
        ) : (
          <p className="warning" role="alert">
            <TriangleAlert />
            {t(
              "Native β-amylase contributes to total activity and masks the response to GA₃.",
              "บีตาอะไมเลสเดิมเพิ่มกิจกรรมรวม ทำให้การตอบสนองต่อ GA₃ ดูน้อยลง",
            )}
          </p>
        )}
        <h3>{t("At 72 hours", "เมื่อครบ 72 ชั่วโมง")} · T0 = 0, T4 = 2 mg/kg</h3>
        <Metrics
          values={[
            [
              t("T0 baseline", "ค่าตั้งต้น T0"),
              summary.baseline.toFixed(1) + " U/g",
            ],
            [t("T4 peak", "ค่าสูงสุด T4"), summary.peak.toFixed(1) + " U/g"],
            [t("Apparent fold", "อัตราส่วนที่วัดได้"), summary.fold.toFixed(2) + "×"],
            [
              t("β-amylase noise at T0", "สัดส่วนบีตาอะไมเลสที่ T0"),
              summary.betaPercent.toFixed(1) + "%",
            ],
          ]}
        />
      </div>
      <Graph
        data={assaySeries(heated)}
        dose
        unit={t("Activity (U/g dry malt)", "กิจกรรม (U/g มอลต์แห้ง)")}
        series={[
          ["h24", "24 h", amber],
          ["h48", "48 h", green],
          ["h72", "72 h", blue],
        ]}
      >
        {!heated && (
          <ReferenceLine
            y={120}
            stroke="var(--axis)"
            strokeDasharray="4 4"
            label={{
              value: "β · T0 ≈ 120 U/g",
              position: "insideTopLeft",
              fontSize: 12,
              fill: "var(--axis)",
            }}
          />
        )}
      </Graph>
    </section>
  );
}
function Decay() {
  const t = useText(),
    [c0, setC0] = useState(20),
    [hours, setHours] = useState(24),
    [showAutoclave, overlay] = useState(true);
  const d = decayAt(c0, hours);
  const autoclaved = t("Autoclaved", "ผ่านหม้อนึ่ง");
  const series: Series[] = [
    ["ph5MgL", "pH 5.0", green],
    ["ph7MgL", "pH 7.0", blue],
  ];
  if (showAutoclave) series.push(["autoclavedMgL", autoclaved, amber]);
  return (
    <section className="card simulator">
      <div className="stack">
        <h2>
          <Hourglass />
          {t("GA₃ decay in water at 30 °C", "การสลายของ GA₃ ในน้ำที่ 30 °C")}
        </h2>
        <Formula tex="C(t) = C_0 e^{-kt} \qquad t_{1/2}=\ln(2)/k" />
        <p className="warning">
          <TriangleAlert />
          {t(
            "Avoid autoclaving at 114 °C. The model assumes 92.5% activity loss from γ-lactone destruction.",
            "หลีกเลี่ยงการนึ่งที่ 114 °C แบบจำลองสมมติว่าสูญเสียฤทธิ์ 92.5% จากการทำลายวง γ-แลกโทน",
          )}
        </p>
        <div className="chips">
          <strong>C₀</strong>
          {[10, 20, 40].map((value) => (
            <button
              key={value}
              aria-pressed={value === c0}
              onClick={() => setC0(value)}
            >
              {value} mg/L
            </button>
          ))}
        </div>
        <Slider
          title={t("Benchtop hold time", "เวลาที่วางบนโต๊ะทดลอง")}
          unit="h"
          value={hours}
          min={0}
          max={96}
          change={setHours}
        />
        <Toggle
          label={t("Show autoclaved curve", "แสดงกราฟหลังผ่านหม้อนึ่ง")}
          value={showAutoclave}
          change={overlay}
        />
        <Metrics
          values={[
            [
              "pH 5.0 · t½ " + d.halfLifePh5.toFixed(2) + " h",
              d.ph5MgL.toFixed(2) + " mg/L",
            ],
            [
              "pH 7.0 · t½ " + d.halfLifePh7.toFixed(2) + " h",
              d.ph7MgL.toFixed(2) + " mg/L",
            ],
            [autoclaved + " · pH 7.0", d.autoclavedMgL.toFixed(2) + " mg/L"],
          ]}
        />
      </div>
      <Graph
        data={decaySeries(c0)}
        unit={t("Active GA₃ (mg/L)", "GA₃ ที่ยังออกฤทธิ์ (mg/L)")}
        series={series}
      >
        <ReferenceLine
          stroke="var(--axis)"
          y={c0 / 2}
          strokeDasharray="5 5"
          label={{
            value: "50%",
            position: "insideTopRight",
            fill: "var(--axis)",
          }}
        />
        <ReferenceLine stroke="var(--axis)" x={hours} strokeDasharray="3 3" />
      </Graph>
    </section>
  );
}
function Acrospire() {
  const t = useText(),
    [dose, setDose] = useState(1),
    [capacity, setK] = useState(50),
    [rate, showRate] = useState(false);
  const model = acrospire(dose, capacity);
  return (
    <section className="card simulator">
      <div className="stack">
        <h2>
          <Sprout />
          {t("Acrospire growth", "การเติบโตของยอดอ่อน")}
        </h2>
        <div className="equations">
          <Formula tex="\frac{dL}{dt}=rL(1-L/K)" />
          <Formula tex="L(t)=\frac{K}{1+((K-L_0)/L_0)e^{-rt}}" />
        </div>
        <div className="chips">
          <button aria-pressed={!rate} onClick={() => showRate(false)}>
            {t("Length", "ความยาว")} L(t)
          </button>
          <button aria-pressed={rate} onClick={() => showRate(true)}>
            {t("Growth rate", "อัตราเติบโต")} dL/dt
          </button>
        </div>
        <Slider
          title={t("GA₃ dose", "ปริมาณ GA₃")}
          value={dose}
          min={0}
          max={2}
          step={0.05}
          unit="mg/kg"
          change={setDose}
        />
        <Slider
          title={t("Carrying capacity K", "ความยาวสูงสุด K")}
          value={capacity}
          min={30}
          max={70}
          unit="mm"
          change={setK}
        />
        <p>L₀ = 2 mm · r = {model.r.toFixed(4)} h⁻¹</p>
        <Metrics
          values={[
            [
              t("Inflection time t*", "เวลาที่จุดเปลี่ยนเว้า t*"),
              model.inflection.toFixed(2) + " h",
            ],
            [
              t("Max rate rK/4", "อัตราสูงสุด rK/4"),
              model.maxRate.toFixed(3) + " mm/h",
            ],
          ]}
        />
      </div>
      <Graph
        data={acrospireSeries(dose, capacity)}
        unit={
          rate
            ? t("Growth rate (mm/h)", "อัตราเติบโต (mm/h)")
            : t("Length (mm)", "ความยาว (mm)")
        }
        series={[
          [
            rate ? "rate" : "length",
            "GA₃ · " + dose.toFixed(2) + " mg/kg",
            blue,
          ],
          [
            rate ? "controlRate" : "controlLength",
            t("T0 control", "ชุดควบคุม T0"),
            green,
          ],
        ]}
      >
        <ReferenceLine
          x={model.inflection}
          stroke="var(--axis)"
          strokeDasharray="3 3"
          label={{
            value: "t*",
            fill: "var(--axis)",
            position: "insideTopRight",
          }}
        />
      </Graph>
    </section>
  );
}
export default function Ga3Simulator() {
  const t = useText();
  return (
    <div className="stack">
      <p>
        {t(
          "Simulated malting experiments. These controls are independent of the Virtual Lab sample.",
          "การจำลองการทำมอลต์ การตั้งค่าในหน้านี้แยกจากตัวอย่างในห้องแล็บ",
        )}
      </p>
      <Assay />
      <Decay />
      <Acrospire />
    </div>
  );
}

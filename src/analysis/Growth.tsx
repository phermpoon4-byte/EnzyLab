import { useState, useMemo } from "react";
import { ChevronDown, Sprout } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { growthRate, growthStudy, units, seeds } from "../science/malting";
import { Formula, Slider, useText } from "../ui";
const control = growthStudy(0);
export function Growth({ initial }: { initial: number }) {
  const t = useText();
  const [expanded, show] = useState(false);
  const [dose, setDose] = useState(initial);
  const points = useMemo(
    () =>
      growthStudy(dose).map((point, i) => ({
        ...point,
        control: control[i].length,
      })),
    [dose],
  );
  return (
    <div className="growth card">
      <button
        className="row w-full"
        aria-expanded={expanded}
        onClick={() => show(!expanded)}
      >
        <span className="flex gap-2 items-center">
          <Sprout />
          {t("GA₃ and logistic seedling growth", "การเติบโตแบบโลจิสติกกับ GA₃")}
        </span>
        <ChevronDown className={expanded ? "rotate-180" : ""} />
      </button>
      {expanded && (
        <div className="growth-content">
          <div className="stack">
            <Formula tex="dL/dt = rL(1 - L/K)" />
            <Slider
              title={t("GA₃ concentration", "ความเข้มข้น GA₃")}
              min={0}
              max={40}
              step={0.5}
              unit="mg/L"
              value={dose}
              change={setDose}
            />
            <b>r = {growthRate(dose).toFixed(4)} h⁻¹ · K = 80 mm</b>
            <p>
              {t("Illustrative mean length for", "ความยาวเฉลี่ยจำลองจาก")} {units}{" "}
              {t("units ×", "หน่วยทดลอง ×")} {seeds}{" "}
              {t(
                "seeds per unit over 120 h. Each dose sets a constant r. These curves are model predictions.",
                "เมล็ดต่อหน่วย ในช่วง 120 ชั่วโมง แต่ละความเข้มข้นกำหนดค่า r คงที่ เส้นกราฟเป็นค่าทำนายของแบบจำลอง",
              )}
            </p>
          </div>
          <div className="plot">
            <ResponsiveContainer minWidth={20} minHeight={20}>
              <LineChart
                data={points}
                margin={{ top: 10, right: 20, bottom: 6 }}
              >
                <CartesianGrid stroke="var(--grid)" strokeDasharray="4 4" />
                <XAxis
                  dataKey="hours"
                  type="number"
                  domain={[0, 120]}
                  ticks={[0, 24, 48, 72, 96, 120]}
                  height={52}
                  label={{
                    value: t("Time (h)", "เวลา (ชม.)"),
                    position: "insideBottom",
                  }}
                />
                <YAxis
                  domain={[0, 80]}
                  width={52}
                  label={{
                    value: t("Length (mm)", "ความยาว (มม.)"),
                    angle: -90,
                    position: "insideLeft",
                    textAnchor: "middle",
                  }}
                />
                <Tooltip
                  labelFormatter={(v) => v + " h"}
                  formatter={(v) => Number(v).toFixed(2) + " mm"}
                />
                <Legend />
                <Line
                  dataKey="length"
                  name={"GA₃ " + dose + " mg/L"}
                  stroke="var(--blue)"
                  strokeWidth={3}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  dataKey="control"
                  name={t("Control", "ชุดควบคุม")}
                  stroke="var(--jade)"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}

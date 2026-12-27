import { K_PH5, K_PH7 } from "../science/ga3";
import { useState } from "react";
import { Droplets, Sprout } from "lucide-react";
import { sprayPlan, stability } from "../science/malting";
import { useText, Slider } from "../ui";

export const initialSpray = { grams: "200", replicates: "4", purity: "90" };
type Inputs = typeof initialSpray;
const fmt = (n: number, places = 4) => String(Number(n.toFixed(places)));
export function Spray({
  values,
  setValues,
}: {
  values: Inputs;
  setValues: (v: Inputs) => void;
}) {
  const t = useText();
  const columns = [
    t("Group", "กลุ่ม"),
    "mg/kg",
    "mg/L",
    "µM",
    "B (mL)",
    t("95% EtOH (µL)", "เอทานอล 95% (µL)"),
    t("DI water (mL)", "น้ำบริสุทธิ์ (mL)"),
    t("EtOH %", "เอทานอล %"),
  ];
  const grams = Number(values.grams),
    n = Number(values.replicates),
    purity = Number(values.purity);
  const valid =
    grams > 0 &&
    grams <= 100000 &&
    Number.isInteger(n) &&
    n >= 1 &&
    n <= 100 &&
    purity > 0 &&
    purity <= 100;
  const plan = valid ? sprayPlan(grams, n, purity) : null;
  return (
    <div className="spray stack">
      <h3>
        <Droplets />
        {t("GA₃ casting spray calculator", "คำนวณสเปรย์ GA₃ สำหรับทำมอลต์")}
      </h3>
      <div className="fields">
        {(["grams", "replicates", "purity"] as const).map((key, i) => (
          <label key={key}>
            {
              [
                t("Grain per replicate (g)", "มวลเมล็ดต่อซ้ำ (g)"),
                t("Replicates", "จำนวนซ้ำ"),
                t("COA purity (%)", "ความบริสุทธิ์ตามใบรับรอง (%)"),
              ][i]
            }
            <input
              type="number"
              min={i === 1 ? 1 : 0}
              max={i === 0 ? 100000 : 100}
              step={i === 1 ? 1 : "any"}
              value={values[key]}
              onChange={(e) => setValues({ ...values, [key]: e.target.value })}
            />
          </label>
        ))}
      </div>
      {!plan ? (
        <p role="alert">
          {t(
            "Use 0 < mass ≤ 100,000 g, 1–100 whole replicates and purity above 0% up to 100%.",
            "ใช้มวลมากกว่า 0 ถึง 100,000 g จำนวนซ้ำเต็ม 1–100 และความบริสุทธิ์มากกว่า 0 ถึง 100%",
          )}
        </p>
      ) : (
        <>
          <p>
            {t("Spray volume", "ปริมาตรพ่น")} <b>{fmt(plan.perRep)} mL</b>{" "}
            {t("per replicate", "ต่อซ้ำ")} · <b>{fmt(plan.volume)} mL</b>{" "}
            {t(
              "per group at 0.08% v/v ethanol, including T0.",
              "ต่อกลุ่ม ที่เอทานอล 0.08% โดยปริมาตร รวมกลุ่มควบคุม T0",
            )}
          </p>
          <div className="stocks">
            <div>
              <b>{t("Stock A", "สารตั้งต้น A")} · 1,000 mg/L</b>
              <p>
                {t("Dissolve", "ละลาย")} {fmt(plan.powderMg, 6)} mg{" "}
                {t("of powder in", "ของผง GA₃ ใน")} {fmt(plan.ethanolA, 6)} mL{" "}
                {t(
                  "of 95% ethanol. Add DI water to",
                  "เอทานอล 95% เติมน้ำปราศจากไอออนจนครบ",
                )}{" "}
                {plan.volumeA} mL.
              </p>
            </div>
            <div>
              <b>{t("Stock B", "สารตั้งต้น B")} · 100 mg/L</b>
              <p>
                {t("Take", "ใช้")} {plan.transferA} mL{" "}
                {t("of A. Add DI water to", "ของ A เติมน้ำปราศจากไอออนจนครบ")}{" "}
                {plan.volumeB} mL. {t("Total B needed", "ปริมาตร B ที่ใช้รวม")}{" "}
                {fmt(plan.requiredB)} mL.
              </p>
            </div>
          </div>
          <div className="scroll">
            <table className="spray-table">
              <thead>
                <tr>
                  {columns.map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {plan.groups.map((g, i) => (
                  <tr key={i}>
                    {[
                      "T" + i,
                      g.dose.toFixed(2),
                      g.mgL,
                      fmt(g.micromolar, 3),
                      fmt(g.stockB),
                      fmt(g.supplementUL, 5),
                      fmt(g.water, 6),
                      g.ethanolPercent.toFixed(2),
                    ].map((cell, j) => (
                      <td key={j} data-label={columns[j]}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            {t(
              "Volumes are per group. Add supplemental 95% ethanol, then top up to the final volume with DI water. Values are rounded for display. Use a larger batch for very small transfers.",
              "ปริมาตรในตารางเป็นค่าต่อกลุ่ม เติมเอทานอล 95% ตามตารางแล้วปรับปริมาตรด้วยน้ำปราศจากไอออน ตัวเลขที่แสดงปัดเศษแล้ว หากปริมาตรน้อยเกินตวงให้เพิ่มขนาดชุด",
            )}
          </p>
        </>
      )}
      <Reference />
    </div>
  );
}
function Reference() {
  const t = useText();
  const [hours, setHours] = useState(24),
    [crop, setCrop] = useState(0);
  return (
    <div className="reference stack">
      <h3>
        <Sprout />
        {t("GA₃ in water at 30 °C", "เสถียรภาพของ GA₃ ในน้ำที่ 30 °C")}
      </h3>
      <Slider
        title={t("Storage time", "เวลาที่เก็บ")}
        value={hours}
        change={setHours}
        min={0}
        max={96}
        unit={t("h", "ชม.")}
      />
      <div className="stocks">
        {[K_PH5, K_PH7].map((k, i) => {
          const result = stability(k, hours);
          return (
            <div key={k}>
              <b>
                pH {i ? 7 : 5}.0 · {(100 * result.remaining).toFixed(1)}%{" "}
                {t("remaining", "คงเหลือ")}
              </b>
              <p>
                k = {k} h⁻¹ · {t("half-life", "ครึ่งชีวิต")}{" "}
                {result.halfLife.toFixed(2)} h
              </p>
            </div>
          );
        })}
      </div>
      <p>
        {t("First-order decay", "การสลายตัวอันดับหนึ่ง")} · C/C₀ = e⁻ᵏᵗ.{" "}
        {t(
          "Project reference at pH 7.0 ≈ 21.6 h.",
          "ค่าอ้างอิงโครงงานที่ pH 7.0 ≈ 21.6 ชม.",
        )}{" "}
        <strong>
          {t(
            "Do not boil or autoclave GA₃ solutions.",
            "ห้ามต้มหรือนึ่งฆ่าเชื้อสารละลาย GA₃ ด้วยความดัน",
          )}
        </strong>
      </p>
      <div className="chips">
        {[
          t("Barley", "ข้าวบาร์เลย์"),
          t("Thai Riceberry", "ข้าวไรซ์เบอร์รีไทย"),
          t("Young green coconut water", "น้ำมะพร้าวอ่อน"),
        ].map((label, i) => (
          <button key={i} aria-pressed={crop === i} onClick={() => setCrop(i)}>
            {label}
          </button>
        ))}
      </div>
      <p>
        {
          [
            t(
              "Barley malting reference range 14–22 °C. This is a grain temperature, separate from the enzyme assay bath.",
              "อุณหภูมิอ้างอิงในการทำมอลต์ข้าวบาร์เลย์ 14–22 °C เป็นอุณหภูมิของเมล็ด แยกจากอ่างน้ำทดสอบเอนไซม์",
            ),
            t(
              "Gluten-free Thai Riceberry at about 30 °C. The project uses a twofold α-amylase response to 10 mg/L GA₃ as its reference.",
              "ข้าวไรซ์เบอร์รีไทยปราศจากกลูเตน ที่ประมาณ 30 °C โครงงานใช้การเพิ่มกิจกรรมแอลฟาอะไมเลสเป็นสองเท่าที่ GA₃ 10 mg/L เป็นค่าอ้างอิง",
            ),
            t(
              "Natural bioassay benchmark: GA₃ 13.09 ng/mL and GA₁ 5.82 ng/mL. Both fall numerically within the barley half-seed linear range of 0.35–34.64 ng/mL. Malting sprays contain 5,000–40,000 ng/mL GA₃. GA₁ and GA₃ are distinct analytes.",
              "ค่าอ้างอิงทางชีวภาพในน้ำมะพร้าวอ่อน GA₃ 13.09 ng/mL และ GA₁ 5.82 ng/mL อยู่ในช่วงเชิงเส้นของการทดสอบด้วยครึ่งเมล็ดข้าวบาร์เลย์ 0.35–34.64 ng/mL สเปรย์ทำมอลต์มี GA₃ 5,000–40,000 ng/mL โดย GA₁ และ GA₃ เป็นสารคนละชนิด",
            ),
          ][crop]
        }
      </p>
    </div>
  );
}

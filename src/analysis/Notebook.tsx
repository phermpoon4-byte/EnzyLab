import { useInhibition, useAssayName } from "../Assays";
import { useState } from "react";
import {
  Download,
  Trash2,
  Pipette,
  ChartColumn,
  BookOpen,
  Play,
} from "lucide-react";
import { Slider, Toggle, useText, Select, Modal } from "../ui";
import { treatments, series, download, type Plan, type Row } from "./records";
import { format } from "./Plots";
import { mean, sd, anova } from "./stats";
import type { Settings } from "../science/model";

function useTreatment() {
  const t = useText();
  return (s: Row["treatment"]) =>
    t(
      s,
      {
        "Serial dilution": "เจือจางต่อเนื่อง",
        "Positive control": "ชุดควบคุมบวก",
        "Negative control": "ชุดควบคุมลบ",
        "Sample blank": "แบลงก์ตัวอย่าง",
        Manual: "บันทึกเอง",
      }[s],
    );
}
export function Protocol({
  p,
  plan,
  setPlan,
  run,
}: {
  p: Settings;
  plan: Plan;
  setPlan: (p: Plan) => void;
  run: () => void;
}) {
  const t = useText(),
    name = useTreatment();
  const update = (changes: Partial<Plan>) => setPlan({ ...plan, ...changes });
  const tubes = series(p, plan);
  return (
    <>
      <p>
        {t(
          "Prepare fresh samples at the current temperature, pH and instrument settings. Each tube has a final volume of 1 mL.",
          "เตรียมตัวอย่างใหม่ที่อุณหภูมิ pH และค่าเครื่องวัดปัจจุบัน ปริมาตรสุดท้ายหลอดละ 1 mL",
        )}
      </p>
      <div className="group">
        {treatments.map((group) => (
          <Toggle
            key={group}
            label={name(group)}
            value={plan.groups.includes(group)}
            change={(on) =>
              update({
                groups: on
                  ? [...plan.groups, group]
                  : plan.groups.filter((g) => g !== group),
              })
            }
          />
        ))}
      </div>
      {plan.groups.includes("Serial dilution") && (
        <>
          <Slider
            title={t("Dilution factor", "อัตราการเจือจาง")}
            unit="×"
            min={2}
            max={5}
            value={plan.factor}
            change={(factor) => update({ factor })}
          />
          <p>
            {t("Substrate series", "ความเข้มข้นซับสเตรต")} (mM) ·{" "}
            {tubes
              .filter((a) => a.treatment === "Serial dilution")
              .map((a) => format(a.p.substrate))
              .join(" → ")}
          </p>
          <p>
            {t("Per dilution step, mix", "แต่ละขั้นผสม")}{" "}
            {format(1000 / plan.factor)} µL{" "}
            {t("of the previous solution with", "จากหลอดก่อนหน้ากับ")}{" "}
            {format(1000 - 1000 / plan.factor)} µL{" "}
            {t("matched substrate-free solution.", "สารละลายที่ไม่มีซับสเตรต")}
          </p>
        </>
      )}
      <Slider
        title={t("Replicates", "จำนวนซ้ำ")}
        value={plan.replicates}
        min={1}
        max={10}
        change={(replicates) => update({ replicates })}
      />
      <Slider
        title={t("Incubation", "เวลาบ่ม")}
        unit="s"
        min={5}
        max={300}
        step={5}
        value={plan.seconds}
        change={(seconds) => update({ seconds })}
      />
      <p>
        {t(
          "Positive control excludes inhibitor. Negative control excludes enzyme. Blank excludes both substrate and enzyme.",
          "ชุดควบคุมบวกไม่มีตัวยับยั้ง ชุดควบคุมลบไม่มีเอนไซม์ แบลงก์ไม่มีทั้งซับสเตรตและเอนไซม์",
        )}
      </p>
      <button className="primary w-full" disabled={!tubes.length} onClick={run}>
        <Play size={17} />
        {t("Run protocol", "เริ่มชุดทดลอง")} ({tubes.length * plan.replicates})
      </button>
    </>
  );
}

export function Statistics({
  rows,
  protocol,
}: {
  rows: Row[];
  protocol: () => void;
}) {
  const t = useText(),
    name = useTreatment();
  const [id, choose] = useState("");
  const batches = [
    ...new Set(
      rows.filter((r) => r.treatment !== "Manual").map((r) => r.batch),
    ),
  ].reverse();
  const selected = batches.includes(id) ? id : batches[0];
  const groups = new Map<string, number[]>();
  for (const row of rows)
    if (row.batch === selected) {
      const key = name(row.treatment) + " · " + format(row.substrate) + " mM";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(row.od);
    }
  const stats = anova([...groups.values()]);
  return (
    <section className="card stats stack">
      <div className="row flex-wrap">
        <h2>
          <ChartColumn />
          {t("Protocol statistics", "สถิติชุดทดลอง")}
        </h2>
        {batches.length > 0 ? (
          <Select
            label={t("Batch", "ชุดทดลอง")}
            value={selected}
            onChange={choose}
          >
            {batches.map((v, i) => (
              <option key={v} value={v}>
                #{batches.length - i} ·{" "}
                {new Date(v).toLocaleString(t("en-US", "th-TH"))}
              </option>
            ))}
          </Select>
        ) : (
          <button className="secondary" onClick={protocol}>
            <Pipette />
            {t("Set up protocol", "ตั้งค่าชุดทดลอง")}
          </button>
        )}
      </div>
      {!selected ? (
        <p>
          {t(
            "Run a protocol to compare group means and perform one-way ANOVA.",
            "เริ่มชุดทดลองเพื่อเปรียบเทียบค่าเฉลี่ยและวิเคราะห์ความแปรปรวนทางเดียว",
          )}
        </p>
      ) : (
        <>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>{t("Group", "กลุ่ม")}</th>
                  <th>n</th>
                  <th>{t("Mean ± SD", "ค่าเฉลี่ย ± SD")} (AU)</th>
                </tr>
              </thead>
              <tbody>
                {[...groups].map(([key, g]) => (
                  <tr key={key}>
                    <td>{key}</td>
                    <td>{g.length}</td>
                    <td>
                      {mean(g).toFixed(5)} ± {sd(g)?.toFixed(5) ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3>{t("One-way ANOVA", "การวิเคราะห์ความแปรปรวนทางเดียว (ANOVA)")}</h3>
          <p>
            {stats
              ? "F(" +
                stats.df1 +
                ", " +
                stats.df2 +
                ") = " +
                format(stats.f) +
                " · p " +
                (stats.p < 1e-12 ? "< 10⁻¹²" : "= " + format(stats.p))
              : t(
                  "Requires multiple groups, replicates and nonzero within-group variance. Try enabling lab noise.",
                  "ต้องมีหลายกลุ่ม การทำซ้ำ และความแปรปรวนภายในกลุ่มที่ไม่เป็นศูนย์ ลองเปิดสัญญาณรบกวน",
                )}
          </p>
          <p>
            {t(
              "Assumes independent, normally distributed errors with equal variance.",
              "สมมติให้ค่าคลาดเคลื่อนเป็นอิสระ แจกแจงปกติ และมีความแปรปรวนเท่ากัน",
            )}
          </p>
        </>
      )}
    </section>
  );
}
export function Notebook({
  rows,
  protocol,
  clear,
}: {
  rows: Row[];
  protocol: () => void;
  clear: () => void;
}) {
  const t = useText(),
    name = useTreatment();
  const inhibition = useInhibition(),
    assayName = useAssayName();
  const [confirm, ask] = useState(false);
  return (
    <div className="stack">
      <section className="card stack">
        <div className="row flex-wrap">
          <h2>
            <BookOpen />
            {t("Experiment data", "ข้อมูลการทดลอง")} ({rows.length})
          </h2>
          <div className="flex gap-2 flex-wrap">
            <button
              className="secondary"
              disabled={!rows.length}
              onClick={() => download(rows, "csv")}
            >
              <Download />
              {t("Export CSV", "ส่งออก CSV")}
            </button>
            <button
              className="secondary"
              disabled={!rows.length}
              onClick={() => download(rows, "json")}
            >
              <Download />
              {t("Export JSON", "ส่งออก JSON")}
            </button>
            <button
              className="icon"
              disabled={!rows.length}
              onClick={() => ask(true)}
              aria-label={t("Clear notebook", "ล้างสมุดบันทึก")}
            >
              <Trash2 />
            </button>
          </div>
        </div>
        {rows.length ? (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "#",
                    t("Sample", "ตัวอย่าง"),
                    t("Assay", "วิธีวิเคราะห์"),
                    "GA₃ mg/L",
                    t("β inactivated", "ยับยั้งบีตา"),
                    "[S]₀ mM",
                    "[S] mM",
                    "[E] µM",
                    "°C",
                    "pH",
                    "t (s)",
                    "λ (nm)",
                    "A (AU)",
                    t("Raw", "ค่าดิบ"),
                    t("Blank", "แบลงก์"),
                    "v (µM/s)",
                    "ΔP/Δt (µM/s)",
                    t("Inhibition", "การยับยั้ง"),
                    "[I] mM",
                    t("Replicate", "ซ้ำที่"),
                    t("Time", "เวลา"),
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...rows].reverse().map((r, i) => (
                  <tr key={rows.length - i}>
                    {[
                      rows.length - i,
                      name(r.treatment),
                      assayName(r.assay),
                      r.assay === "classic" ? "—" : r.ga3,
                      r.assay === "classic"
                        ? "—"
                        : r.inactivateBeta
                          ? t("Yes", "ใช่")
                          : t("No", "ไม่"),
                      format(r.substrate),
                      format(r.s),
                      r.enzyme,
                      r.temp,
                      r.ph,
                      r.seconds.toFixed(1),
                      r.wavelength,
                      r.od.toFixed(5),
                      r.raw.toFixed(5),
                      r.blank.toFixed(5),
                      format(r.rate),
                      r.averageRate === null ? "—" : format(r.averageRate),
                      inhibition(r.mode),
                      r.inhibitor,
                      r.replicate,
                      new Date(r.batch).toLocaleString(t("en-US", "th-TH")),
                    ].map((v, j) => (
                      <td key={j}>{v}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>
            {t(
              "Record a point in the virtual lab or run a pipette protocol to start your notebook.",
              "บันทึกจุดจากห้องแล็บหรือเริ่มชุดทดลองเพื่อเพิ่มข้อมูลในสมุดบันทึก",
            )}
          </p>
        )}
        <p>
          {t(
            "v is the instantaneous model rate. ΔP/Δt is the mean rate inferred from absorbance. Data is stored in this browser.",
            "v คืออัตราขณะวัดจากแบบจำลอง ส่วน ΔP/Δt คืออัตราเฉลี่ยจากการดูดกลืนแสง ข้อมูลเก็บไว้ในเบราว์เซอร์นี้",
          )}
        </p>
      </section>
      <Statistics rows={rows} protocol={protocol} />
      {confirm && (
        <Modal
          title={t("Clear all records?", "ลบข้อมูลทั้งหมดหรือไม่")}
          close={() => ask(false)}
        >
          <p>
            {t(
              "This removes all measurements from this browser. Export first to keep a copy.",
              "ข้อมูลทั้งหมดในเบราว์เซอร์นี้จะถูกลบ ส่งออกข้อมูลก่อนหากต้องการสำเนา",
            )}
          </p>
          <button
            className="primary"
            onClick={() => {
              clear();
              ask(false);
            }}
          >
            {t("Clear notebook", "ล้างสมุดบันทึก")}
          </button>
        </Modal>
      )}
    </div>
  );
}

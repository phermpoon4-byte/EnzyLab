import {
  SlidersHorizontal,
  RotateCcw,
  FlaskConical,
  Droplets,
  Thermometer,
  Activity,
  Ban,
  Settings2,
  AudioLines,
  Plus,
} from "lucide-react";
import { AssayControls, useInhibition } from "./Assays";
import { type Settings, modes, assays } from "./science/model";
import { Formula, Select, Slider, Toggle, useText } from "./ui";
import type { Reading } from "./analysis/records";
import { format } from "./analysis/Plots";
type Props = { p: Settings; update: (part: Partial<Settings>) => void };
export function Parameters({
  p,
  update,
  reset,
}: Props & { reset: () => void }) {
  const t = useText(),
    inhibition = useInhibition();
  return (
    <section className="card params">
      <div className="row">
        <h2>
          <SlidersHorizontal />
          {t("Reaction Parameters", "ตัวแปรปฏิกิริยา")}
        </h2>
        <button
          className="icon"
          title={t("Reset parameters", "คืนค่าเริ่มต้น")}
          aria-label={t("Reset parameters", "คืนค่าเริ่มต้น")}
          onClick={reset}
        >
          <RotateCcw size={18} />
        </button>
      </div>
      <Slider
        icon={<FlaskConical />}
        title={
          p.assay === "classic"
            ? t("Substrate [S]", "ซับสเตรต [S]")
            : t("Starch [S]", "แป้ง [S]")
        }
        value={p.substrate}
        unit="mM"
        min={0.1}
        max={10}
        step={0.1}
        change={(substrate) => update({ substrate })}
      />
      <Slider
        icon={<Droplets />}
        title={
          p.assay === "classic"
            ? t("Enzyme [E]", "เอนไซม์ [E]")
            : t("Basal enzyme [E]", "เอนไซม์ตั้งต้น [E]")
        }
        value={p.enzyme}
        unit="µM"
        color="#8951ec"
        min={0}
        max={3}
        step={0.1}
        change={(enzyme) => update({ enzyme })}
      />
      <Bath p={p} update={update} />
      <Slider
        icon={<Activity />}
        title="pH"
        value={p.ph}
        color="#00a995"
        min={1}
        max={14}
        step={0.1}
        change={(ph) => update({ ph })}
      />
      <div className="inhibitor">
        <div className="flex items-center gap-2">
          <Ban />
          {t("Inhibitor", "ตัวยับยั้ง")}
        </div>
        <Select
          label={t("Inhibitor", "ตัวยับยั้ง")}
          value={p.mode}
          onChange={(v) =>
            update({
              mode: v as Settings["mode"],
              inhibitor: v === "None" ? 0 : p.inhibitor || 1,
            })
          }
        >
          {modes.map((m) => (
            <option key={m} value={m}>
              {inhibition(m)}
            </option>
          ))}
        </Select>
      </div>
      {p.mode !== "None" && (
        <Slider
          color="#cd457c"
          title={t("Inhibitor [I]", "ตัวยับยั้ง [I]")}
          value={p.inhibitor}
          unit="mM"
          min={0}
          max={5}
          step={0.1}
          change={(inhibitor) => update({ inhibitor })}
        />
      )}
    </section>
  );
}
export function Bath({ p, update }: Props) {
  const t = useText();
  return (
    <Slider
      icon={<Thermometer />}
      title={t("Temperature", "อุณหภูมิ")}
      value={p.temp}
      unit="°C"
      color="#f68332"
      min={5}
      max={85}
      change={(temp) => update({ temp })}
    />
  );
}
export function Instrument({
  data: d,
  configure,
  record,
}: {
  data: Reading;
  configure: () => void;
  record: () => void;
}) {
  const t = useText();
  return (
    <section className="card instrument">
      <div className="row">
        <h2>
          <AudioLines />
          {t("Spectrophotometer", "เครื่องวัดการดูดกลืนแสง")}
        </h2>
        <button
          className="icon"
          onClick={configure}
          title={t("Instrument settings", "ตั้งค่าเครื่องวัด")}
          aria-label={t("Instrument settings", "ตั้งค่าเครื่องวัด")}
        >
          <Settings2 />
        </button>
      </div>
      <button className="readout" onClick={configure}>
        <span>
          {t("Absorbance", "การดูดกลืนแสง")}
          <strong data-testid="od">
            {d.od.toFixed(3)} <small>AU</small>
          </strong>
        </span>
        <span>
          {t("Wavelength", "ความยาวคลื่น")}
          <strong>
            {d.wavelength} <small>nm</small>
          </strong>
        </span>
      </button>
      <div className="tablet-progress">
        <div className="row">
          <span>{t("Substrate left", "ซับสเตรตคงเหลือ")}</span>
          <b>{format(d.s)} mM</b>
        </div>
        <div className="row">
          <span>{t("Product", "ผลิตภัณฑ์")}</span>
          <b>{format(d.product)} mM</b>
        </div>
        <div className="row">
          <span>{t("Active fraction", "สัดส่วนเอนไซม์ที่ทำงาน")}</span>
          <b>{(100 * d.active).toFixed(2)}%</b>
        </div>
      </div>
      <div className="row rate">
        <span>{t("Reaction rate", "อัตราปฏิกิริยา")} (v)</span>
        <b>{format(d.rate)} µM/s</b>
      </div>
      <button className="secondary record" onClick={record}>
        <Plus />
        {t("Record Data", "บันทึกข้อมูล")}
      </button>
    </section>
  );
}
export function Optics({ p, update, data: d }: Props & { data: Reading }) {
  const t = useText();
  return (
    <>
      <AssayControls p={p} update={update} />
      <Formula tex={"A = \\varepsilon l c"} />
      {p.assay !== "classic" && (
        <p>
          {p.assay === "iodine"
            ? t(
                "Absorbance falls as starch is consumed.",
                "การดูดกลืนแสงลดลงเมื่อแป้งถูกย่อย",
              )
            : t(
                "Absorbance increases with reducing sugar concentration.",
                "การดูดกลืนแสงเพิ่มตามความเข้มข้นของน้ำตาลรีดิวซ์",
              )}{" "}
          · α {format(d.alphaRate)} + β {format(d.betaRate)} µM/s
        </p>
      )}
      <Slider
        title={t("Wavelength", "ความยาวคลื่น")}
        min={Math.max(340, assays[p.assay].peak - 95)}
        max={assays[p.assay].peak + 95}
        value={p.wavelength}
        unit="nm"
        change={(wavelength) => update({ wavelength })}
      />
      <Slider
        title={t("Matrix background", "สีพื้นของตัวอย่าง")}
        min={0}
        max={1}
        step={0.01}
        value={p.background}
        unit="AU"
        change={(background) => update({ background })}
      />
      <div className="group">
        <Toggle
          label={t("Subtract sample blank", "หักค่าแบลงก์ตัวอย่าง")}
          value={p.subtract}
          change={(subtract) => update({ subtract })}
        />
        <Toggle
          label={t("Lab noise", "สัญญาณรบกวน") + " (σ = 0.004 AU)"}
          value={p.noise}
          change={(noise) => update({ noise })}
        />
        <Toggle
          label={t("Baseline drift", "การเลื่อนของเส้นฐาน") + " (+0.0002 AU/s)"}
          value={p.drift}
          change={(drift) => update({ drift })}
        />
      </div>
      {p.drift && p.subtract && (
        <p>
          {t(
            "Matched blank subtraction cancels the shared baseline drift.",
            "การหักค่าแบลงก์ที่วัดพร้อมกันช่วยหักล้างการเลื่อนของเส้นฐานที่เกิดร่วมกัน",
          )}
        </p>
      )}
      <p>
        {t("Raw sample", "ค่าดิบ")} {d.raw.toFixed(4)} AU ·{" "}
        {t("Sample blank", "แบลงก์")} {d.blank.toFixed(4)} AU
      </p>
      <h3>
        {t("Absorbance", "การดูดกลืนแสง")} {d.od.toFixed(4)} AU
      </h3>
    </>
  );
}

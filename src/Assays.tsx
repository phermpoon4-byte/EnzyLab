import { Sprout, TriangleAlert } from "lucide-react";
import { type Settings, type Assay, preset } from "./science/model";
import { ga3Levels } from "./science/malting";
import { Select, Toggle, useText } from "./ui";
export function useAssayName() {
  const t = useText();
  return (id: Assay) =>
    ({
      iodine: t(
        "GA₃ α-Amylase · Starch–Iodine",
        "แอลฟาอะไมเลสจาก GA₃ · แป้ง–ไอโอดีน",
      ),
      dns: t(
        "GA₃ α-Amylase · DNS Reducing Sugars",
        "แอลฟาอะไมเลสจาก GA₃ · น้ำตาลรีดิวซ์ DNS",
      ),
      classic: t("General Enzyme Assay", "จลนศาสตร์เอนไซม์ทั่วไป"),
    })[id];
}
export function useInhibition() {
  const t = useText();
  return (m: Settings["mode"]) =>
    t(
      m,
      {
        None: "ไม่มี",
        Competitive: "แบบแข่งขัน",
        "Non-competitive": "แบบไม่แข่งขัน",
        Uncompetitive: "แบบจับเฉพาะเอนไซม์ที่จับซับสเตรตแล้ว",
      }[m],
    );
}
export type AssayProps = {
  p: Settings;
  update: (part: Partial<Settings>) => void;
};
export function AssayControls({ p, update }: AssayProps) {
  const t = useText(),
    name = useAssayName();
  const cereal = p.assay !== "classic";
  return (
    <div className="assay-box">
      <div className="assays">
        <div className="assay-select">
          <span className="assay-icon">
            <Sprout />
          </span>
          <div>
            <Select
              label={t("Assay preset", "วิธีวิเคราะห์")}
              value={p.assay}
              onChange={(v) => update(preset(v as Assay))}
            >
              {(["iodine", "dns", "classic"] as const).map((id) => (
                <option key={id} value={id}>
                  {name(id)} ({preset(id).wavelength} nm)
                </option>
              ))}
            </Select>
            <p>
              {p.assay === "classic"
                ? t("Classic enzyme kinetics", "แบบจำลองเอนไซม์พื้นฐาน")
                : t("Cereal malting", "การทำมอลต์ธัญพืช")}{" "}
              · pH {p.ph.toFixed(1)}
              {p.assay === "iodine" ? " · 20 mM CaCl₂" : ""}
            </p>
          </div>
        </div>
        {cereal && (
          <>
            <div className="dose">
              <span>{t("GA₃ spray", "สเปรย์ GA₃")}</span>
              <Select
                label={t("GA₃ spray", "สเปรย์ GA₃")}
                value={String(p.ga3)}
                onChange={(v) => update({ ga3: Number(v) })}
              >
                {ga3Levels.map((g) => (
                  <option key={g} value={g}>
                    {g} mg/L
                  </option>
                ))}
              </Select>
            </div>
            <div className="heat">
              <Toggle
                label={t("Inactivate β-amylase", "ยับยั้งบีตาอะไมเลส")}
                value={p.inactivateBeta}
                change={(inactivateBeta) => update({ inactivateBeta })}
              />
              <p>
                {t("Pretreatment", "เตรียมตัวอย่าง")} · 70 °C / 15{" "}
                {t("min", "นาที")} + CaCl₂
              </p>
            </div>
          </>
        )}
      </div>
      {cereal && !p.inactivateBeta && (
        <div className="warning" role="alert">
          <TriangleAlert />
          {t(
            "Native β-amylase remains active. DNS measures reducing sugars from total amylolytic activity, including β-amylase independent of GA₃. Starch loss also includes both enzymes. Neither signal isolates GA₃-induced α-amylase.",
            "บีตาอะไมเลสเดิมในเมล็ดยังทำงานโดยไม่ขึ้นกับ GA₃ วิธี DNS วัดน้ำตาลรีดิวซ์จากการย่อยแป้งรวม ส่วนวิธีไอโอดีนวัดแป้งที่เหลือจากการย่อยของเอนไซม์ทั้งสอง จึงแยกผลของแอลฟาอะไมเลสที่กระตุ้นด้วย GA₃ ไม่ได้",
          )}
        </div>
      )}
    </div>
  );
}

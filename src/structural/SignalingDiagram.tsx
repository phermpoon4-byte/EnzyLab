import { useState } from "react";
import { ArrowUpRight, Workflow } from "lucide-react";
import { useText } from "../ui";

export function SignalingDiagram({ jump }: { jump: () => void }) {
  const t = useText(),
    [active, setActive] = useState(0);
  const steps = [
    [
      t("GA₃ entry", "GA₃ เข้าสู่เซลล์"),
      t(
        "Gibberellin reaches the aleurone layer surrounding the starchy endosperm of the germinating grain.",
        "จิบเบอเรลลินเข้าสู่ชั้นอะลิวโรนรอบเอนโดสเปิร์มที่สะสมแป้งในเมล็ดที่กำลังงอก",
      ),
    ],
    [
      t("GID1A lid closure", "ฝาปิดของ GID1A"),
      t(
        "GA₃ binding closes the receptor lid and creates a recognition surface for DELLA. The Arabidopsis structure 2ZSH illustrates this interaction.",
        "GA₃ จับกับตัวรับและทำให้ฝาปิดลง เกิดบริเวณจับโปรตีน DELLA ตัวอย่างโครงสร้าง 2ZSH มาจากอะราบิดอปซิส",
      ),
    ],
    [
      t("DELLA degradation", "การสลาย DELLA"),
      t(
        "The SCF complex promotes ubiquitination of DELLA repressors such as barley SLN1 or rice SLR1. The 26S proteasome degrades the tagged proteins.",
        "คอมเพล็กซ์ SCF ส่งเสริมการติดยูบิควิตินที่โปรตีนกดการแสดงออก DELLA เช่น SLN1 ในข้าวบาร์เลย์ หรือ SLR1 ในข้าว จากนั้นโปรตีเอโซม 26S ย่อยโปรตีนที่ถูกติดป้าย",
      ),
    ],
    [
      t("GAMYB activation", "กระตุ้น GAMYB"),
      t(
        "Relief of DELLA repression enables the transcription factor GAMYB to activate gibberellin-responsive promoters.",
        "เมื่อพ้นการกดของ DELLA ปัจจัยการถอดรหัส GAMYB จึงกระตุ้นโปรโมเตอร์ที่ตอบสนองต่อจิบเบอเรลลินได้",
      ),
    ],
    [
      t("New α-amylase", "สร้างแอลฟาอะไมเลส"),
      t(
        "De novo α-amylase transcription is followed by translation and secretion into the endosperm, where starch hydrolysis supports seedling growth.",
        "มีการถอดรหัสยีนแอลฟาอะไมเลสใหม่ แปลรหัสและหลั่งเอนไซม์เข้าสู่เอนโดสเปิร์มเพื่อย่อยแป้งและสนับสนุนการเจริญของต้นกล้า",
      ),
    ],
  ];
  return (
    <section className="card cascade stack">
      <div className="row flex-wrap">
        <h2>
          <Workflow />
          {t("Cereal aleurone signaling", "การส่งสัญญาณในชั้นอะลิวโรนของธัญพืช")}
        </h2>
        <button className="secondary" onClick={jump}>
          {t("View 2ZSH", "ดูโครงสร้าง 2ZSH")}
          <ArrowUpRight />
        </button>
      </div>
      <div className="cascade-steps">
        {steps.map(([name], i) => (
          <button
            key={i}
            onClick={() => setActive(i)}
            aria-pressed={i === active}
          >
            <svg
              width="52"
              height="42"
              viewBox="0 0 52 42"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {
                [
                  <path d="M5 16h15m12 0h15M5 23h15m12 0h15M26 5v29m-6-6 6 6 6-6" />,
                  <g>
                    <path d="M9 19q1 19 17 19t17-19L33 26H19Z" />
                    <path d="m10 11 9-7h14l9 7" />
                    <circle cx="26" cy="16" r="6" />
                  </g>,
                  <g>
                    <path d="M15 13h22l-3 19H18ZM20 19h12m-12 6h12M16 6l8 3 6-5 7 4M20 37l3-1m5 0 4 2" />
                  </g>,
                  <path d="M6 24q10 15 20 0t20 0M6 24q10-15 20 0t20 0M14 20v8m24-9v10M26 5v10m-5-4 5 5 5-5" />,
                  <g>
                    <path d="M8 23C2 9 22 1 27 10 39 1 51 20 40 25 42 42 19 41 18 32 8 36 5 29 8 23Z" />
                    <path d="M16 23q8-18 12-3t9 0" />
                  </g>,
                ][i]
              }
            </svg>
            <span>
              {i + 1}. {name}
            </span>
          </button>
        ))}
      </div>
      <p className="insight" aria-live="polite">
        {steps[active][1]}
      </p>
    </section>
  );
}

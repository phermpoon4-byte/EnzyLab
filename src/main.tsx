import { createRoot } from "react-dom/client";
import {
  useState,
  useEffect,
  useMemo,
  useRef,
  useLayoutEffect,
  lazy,
  Suspense,
} from "react";
import {
  FlaskConical,
  Atom,
  Sprout,
  Moon,
  Sun,
  BookOpen,
  ChartNoAxesCombined,
  Globe,
  CircleHelp,
  Pipette,
  Play,
  Pause,
  Check,
  ChevronDown,
} from "lucide-react";
import { AssayControls } from "./Assays";
import { Growth } from "./analysis/Growth";
import { Spray, initialSpray } from "./analysis/Spray";
import "./fonts.css";
import "./styles.css";
import {
  advance,
  preset,
  fresh,
  snapshot,
  observe,
  type Settings,
} from "./science/model";
import { Language, Modal, Formula } from "./ui";
import { Parameters, Bath, Instrument, Optics } from "./Controls";
import { KineticPlot, Standard, format } from "./analysis/Plots";
import { Notebook, Protocol, Statistics } from "./analysis/Notebook";
import { runProtocol, type Row, type Plan } from "./analysis/records";
import { Scene } from "./scene3d/Scene";
import type { Device } from "./scene3d/World";

const MolecularLab = lazy(() => import("./structural/MolecularLab"));
const Ga3Simulator = lazy(() => import("./analysis/Ga3Simulator"));
type Overlay = Device | "help" | "mm" | "lb" | null;
const initial = preset("iodine");
const example = (p = initial) => advance(p, fresh(p), 30);
function saved<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
  } catch {
    return fallback;
  }
}
function App() {
  const [thai, setThai] = useState(() => saved("enzylab.thai", false));
  const t = (en: string, th: string) => (thai ? th : en);
  const [page, setPage] = useState(0);
  function navigate(index: number) {
    setPage(index);
    window.scrollTo(0, 0);
  }
  const [dark, setDark] = useState(() =>
    document.documentElement.classList.contains("dark"),
  );
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", dark ? "#091528" : "#edf4ff");
    try {
      localStorage.setItem("enzylab.theme", dark ? "dark" : "light");
    } catch {
      /* Theme remains usable in memory. */
    }
  }, [dark]);
  const [modal, open] = useState<Overlay>(null);
  const [p, set] = useState(initial);
  const [sample, load] = useState(example);
  const [status, state] = useState<"ready" | "running" | "paused">("ready");
  const [rows, save] = useState<Row[]>(() => {
    const stored = saved<Row[]>("enzylab.rows.1", []);
    if (!Array.isArray(stored)) return [];
    return stored
      .filter(
        (row) =>
          row &&
          typeof row.s === "number" &&
          typeof row.batch === "string" &&
          typeof row.od === "number",
      )
      .map((row) =>
        row.assay
          ? row
          : {
              ...row,
              assay: "classic",
              ga3: 0,
              inactivateBeta: false,
              calcium: 0,
              alphaRate: row.rate,
              betaRate: 0,
              analyte: row.product,
            },
      );
  });
  const [cast, showCast] = useState(false);
  const [spray, setSpray] = useState(initialSpray);
  const [plan, setPlan] = useState<Plan>({
    groups: [
      "Serial dilution",
      "Positive control",
      "Negative control",
      "Sample blank",
    ],
    factor: 2,
    replicates: 3,
    seconds: 30,
  });
  const [toast, notify] = useState(0);
  const [storageError, error] = useState(false);
  const running = status === "running";
  const { assay, substrate, wavelength, background, noise, drift, subtract } =
    p;
  const { s, seconds } = sample;
  const optics = useMemo(
    () =>
      observe(
        { assay, substrate, wavelength, background, noise, drift, subtract },
        { s, seconds },
      ),
    [
      assay,
      substrate,
      wavelength,
      background,
      noise,
      drift,
      subtract,
      s,
      seconds,
    ],
  );
  const data = useMemo(() => snapshot(p, sample, optics), [p, sample, optics]);
  useEffect(() => {
    document.documentElement.lang = thai ? "th" : "en";
    try {
      localStorage.setItem("enzylab.thai", JSON.stringify(thai));
    } catch {
      error(true);
    }
  }, [thai]);
  useEffect(() => {
    try {
      localStorage.setItem("enzylab.rows.1", JSON.stringify(rows));
      error(false);
    } catch {
      error(true);
    }
  }, [rows]);
  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => notify(0), 3000);
    return () => clearTimeout(timeout);
  }, [toast]);
  const last = useRef(0);
  function tick() {
    const now = performance.now();
    const dt = (now - last.current) / 1000;
    last.current = now;
    load((s) => advance(p, s, dt));
  }
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(tick, 200);
    return () => clearInterval(timer);
  }, [running, p]);
  function start() {
    if (status === "ready") load(fresh(p));
    if (running) tick();
    else last.current = performance.now();
    state(running ? "paused" : "running");
  }
  function update(part: Partial<Settings>) {
    if (running) tick();
    const next = { ...p, ...part };
    set(next);
    if ("assay" in part || "ga3" in part || "inactivateBeta" in part) {
      // Compare pretreatments at the same elapsed endpoint, using fresh extracts.
      load((s) => advance(next, fresh(next), "assay" in part ? 30 : s.seconds));
      state("ready");
    } else if (
      ["substrate", "enzyme", "mode", "inhibitor"].some((k) => k in part)
    ) {
      load(fresh(next));
      state("ready");
    }
  }
  function record() {
    save((prev) => [
      ...prev,
      {
        ...data,
        treatment: "Manual",
        replicate: 1,
        batch: new Date().toISOString(),
      },
    ]);
    notify(Date.now());
  }
  const titles = [
    t("Enzyme Kinetics", "จลนศาสตร์เอนไซม์"),
    t("Data Analysis", "วิเคราะห์ข้อมูล"),
    t("Lab Notebook", "สมุดบันทึก"),
    t("3D Molecules", "โมเลกุล 3 มิติ"),
    t("GA3 Assays", "การวัด GA₃"),
  ];
  const tabs = [
    { index: 0, label: t("Virtual Lab", "ห้องแล็บ"), Icon: FlaskConical },
    { index: 3, label: titles[3], Icon: Atom },
    { index: 4, label: titles[4], Icon: Sprout },
    { index: 1, label: titles[1], Icon: ChartNoAxesCombined },
    { index: 2, label: t("Notebook", "สมุดบันทึก"), Icon: BookOpen },
  ];
  const navigation = tabs.map(({ index, label, Icon }) => (
    <button
      key={index}
      aria-current={page === index ? "page" : undefined}
      onClick={() => navigate(index)}
    >
      <Icon />
      <span>{label}</span>
      {index === 2 && rows.length > 0 && <small>{rows.length}</small>}
    </button>
  ));
  const themeLabel = dark
    ? t("Light theme", "ธีมสว่าง")
    : t("Dark theme", "ธีมมืด");
  const dialogs = {
    help: t("Lab guide", "คู่มือห้องแล็บ"),
    uv: t("Spectrophotometer", "เครื่องวัดการดูดกลืนแสง"),
    rack: t("Experiment protocol", "การจัดชุดทดลอง"),
    bath: t("Water Bath", "อ่างน้ำควบคุมอุณหภูมิ"),
    cell: t("Cuvette", "คิวเวตต์"),
    mm: t("Rate model", "แบบจำลองอัตรา"),
    lb: t("Double reciprocal plot", "กราฟส่วนกลับคู่"),
  };
  const protocol = () => {
    showCast(false);
    open("rack");
  };
  const context = { p, update };
  return (
    <Language.Provider value={thai}>
      <header>
        <div className="shell row">
          <button className="brand" onClick={() => navigate(0)}>
            <img src="./mark.svg" alt="" />
            <span>
              Enzy<span>Lab</span>
            </span>
          </button>
          <nav className="desktop-nav">{navigation}</nav>
          <div className="utilities">
            <div className="language">
              <Globe size={18} />
              {thai ? "TH" : "EN"}
              <ChevronDown size={14} />
              <select
                aria-label={t("Language", "ภาษา")}
                value={thai ? "th" : "en"}
                onChange={(e) => setThai(e.target.value === "th")}
              >
                <option value="en">{t("English", "ภาษาอังกฤษ")}</option>
                <option value="th">ภาษาไทย</option>
              </select>
            </div>
            <button
              className="icon"
              title={themeLabel}
              aria-label={themeLabel}
              onClick={() => setDark((v) => !v)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <button
              className="icon"
              aria-label={dialogs.help}
              title={dialogs.help}
              onClick={() => open("help")}
            >
              <CircleHelp size={21} />
            </button>
          </div>
        </div>
      </header>
      <nav className="mobile-nav md:hidden">{navigation}</nav>
      <main className="shell">
        <div className="row title">
          <div className="flex gap-4 items-center">
            <h1>{titles[page]}</h1>
            {(page === 0 || running) && (
              <span className={"status " + status}>
                <i />
                {running
                  ? t("Running", "กำลังทดลอง")
                  : status === "ready"
                    ? t("Ready", "พร้อม")
                    : t("Paused", "หยุดชั่วคราว")}
              </span>
            )}
          </div>
          <div className="flex gap-3 actions">
            <button className="secondary" onClick={protocol}>
              <Pipette />
              {t("Protocol", "ชุดทดลอง")}
            </button>
            {page === 0 || running ? (
              <button className="primary" onClick={start}>
                {running ? (
                  <Pause fill="currentColor" />
                ) : (
                  <Play fill="currentColor" />
                )}
                {running
                  ? t("Pause", "หยุดชั่วคราว")
                  : status === "paused"
                    ? t("Resume", "ทำต่อ")
                    : t("Run Experiment", "เริ่มทดลอง")}
              </button>
            ) : (
              <button className="primary" onClick={() => navigate(0)}>
                <FlaskConical />
                {t("Virtual Lab", "ห้องแล็บ")}
              </button>
            )}
          </div>
        </div>
        {storageError && (
          <p role="alert">
            {t(
              "Browser storage unavailable. Export before leaving.",
              "บันทึกในเบราว์เซอร์ไม่ได้ โปรดส่งออกก่อนออกจากหน้านี้",
            )}
          </p>
        )}
        {page === 0 && <AssayControls {...context} />}
        {page === 0 ? (
          <div className="dashboard">
            <Scene
              data={data}
              onDevice={open}
              restart={() => {
                state("ready");
                load(fresh(p));
              }}
            />
            <Parameters
              {...context}
              reset={() => {
                const reset = preset(p.assay);
                set(reset);
                load(example(reset));
                state("ready");
              }}
            />
            <KineticPlot data={data} expand={() => open("mm")} />
            <KineticPlot data={data} inverse expand={() => open("lb")} />
            <Instrument
              data={data}
              configure={() => open("uv")}
              record={record}
            />
          </div>
        ) : page === 1 ? (
          <div className="analysis">
            <KineticPlot data={data} />
            <KineticPlot data={data} inverse />
            <Standard p={p} seconds={sample.seconds} />
            <Growth initial={p.ga3} />
            <Statistics rows={rows} protocol={protocol} />
          </div>
        ) : page === 3 || page === 4 ? (
          <Suspense
            fallback={
              <p className="card" role="status">
                {t("Loading lab…", "กำลังโหลดห้องแล็บ…")}
              </p>
            }
          >
            {page === 3 ? <MolecularLab dark={dark} /> : <Ga3Simulator />}
          </Suspense>
        ) : (
          <Notebook rows={rows} protocol={protocol} clear={() => save([])} />
        )}
      </main>
      <footer className="shell">
        <p>
          {t(
            "The Virtual Lab models enzyme kinetics and optics. The GA₃ tabs use deposited structures and illustrative malting models.",
            "ห้องแล็บจำลองจลนศาสตร์เอนไซม์และการวัดแสง ส่วนแท็บ GA₃ ใช้โครงสร้างจากฐานข้อมูลและแบบจำลองการทำมอลต์เพื่อการศึกษา",
          )}
        </p>
        <a
          href="https://www.rcsb.org/structure/2ZSH"
          target="_blank"
          rel="noreferrer"
        >
          RCSB PDB 2ZSH
        </a>{" "}
        ({t("coordinates", "พิกัด")} CC0) · Murase {t("et al.", "และคณะ")},{" "}
        <em>Nature</em> 2008 ·{" "}
        <a
          href="https://pubchem.ncbi.nlm.nih.gov/compound/6466"
          target="_blank"
          rel="noreferrer"
        >
          PubChem CID 6466
        </a>
      </footer>
      {modal && (
        <Modal title={dialogs[modal]} close={() => open(null)}>
          {modal === "rack" && (
            <>
              <div className="protocol-switch">
                <button aria-pressed={!cast} onClick={() => showCast(false)}>
                  {t("Serial dilution", "เจือจางต่อเนื่อง")}
                </button>
                <button aria-pressed={cast} onClick={() => showCast(true)}>
                  {t("GA₃ casting spray", "คำนวณสเปรย์ GA₃")}
                </button>
              </div>
              {cast ? (
                <Spray values={spray} setValues={setSpray} />
              ) : (
                <Protocol
                  {...{ p, plan, setPlan }}
                  run={() => {
                    save((prev) => [...prev, ...runProtocol(p, plan)]);
                    open(null);
                    navigate(2);
                  }}
                />
              )}{" "}
            </>
          )}
          {modal === "uv" && <Optics {...context} data={data} />}
          {modal === "bath" && (
            <>
              <Bath {...context} />
              <p>
                {t("Active enzyme", "เอนไซม์ที่ยังทำงาน")} ·{" "}
                {(sample.active * 100).toFixed(3)}%
              </p>
              <p>
                {t(
                  "Heat damage persists after cooling. Start a fresh sample with the reset button beside the timer.",
                  "การลดอุณหภูมิไม่คืนสภาพเอนไซม์ เริ่มตัวอย่างใหม่ด้วยปุ่มข้างนาฬิกา",
                )}
              </p>
            </>
          )}
          {modal === "cell" && (
            <>
              <p>
                {t("Remaining substrate", "ซับสเตรตคงเหลือ")} · {format(data.s)}{" "}
                mM
              </p>
              <p>
                {t("Product", "ผลิตภัณฑ์")} · {format(data.product)} mM
              </p>
              <p>{t("Path length", "ระยะทางแสง")} · 1 cm</p>
              <button className="primary" onClick={() => open("uv")}>
                {dialogs.uv}
              </button>
            </>
          )}
          {(modal === "mm" || modal === "lb") && (
            <KineticPlot data={data} inverse={modal === "lb"} />
          )}
          {modal === "help" && (
            <>
              <h3>{t("Start a reaction", "เริ่มปฏิกิริยา")}</h3>
              <p>
                {t(
                  "The lab opens with a 30-second example. Run Experiment starts a fresh assay. Pause to inspect a reading. Changing composition or inhibitor prepares a fresh sample. Temperature and pH apply to the next time step.",
                  "เริ่มต้นด้วยตัวอย่างที่บ่มมาแล้ว 30 วินาที กดเริ่มทดลองเพื่อเริ่มใหม่ หยุดชั่วคราวเพื่ออ่านค่า การเปลี่ยนองค์ประกอบหรือตัวยับยั้งจะเตรียมตัวอย่างใหม่ อุณหภูมิและ pH มีผลในช่วงเวลาถัดไป",
                )}
              </p>
              <Formula tex="v = V_{max}[S] / (K_m+[S])" />
              <p>
                {t(
                  "Tap the tube rack for a dilution series, the bath for thermal activity, or the UV–Vis to set wavelength and blank correction. Record Data saves the displayed measurement.",
                  "แตะชั้นหลอดเพื่อเจือจาง อ่างน้ำเพื่อดูกิจกรรมเอนไซม์ หรือเครื่อง UV–Vis เพื่อตั้งความยาวคลื่นและหักค่าแบลงก์ กดบันทึกข้อมูลเพื่อเก็บค่าที่แสดง",
                )}
              </p>
              <h3>{t("Model assumptions", "สมมติฐานของแบบจำลอง")}</h3>
              <p>
                {t(
                  "Teaching model at 37 °C. Cereal assays use pH 5.3 and starch equivalents. The classic assay uses pH 7. Particle motion illustrates collisions. Numerical results come from integrated kinetics. Heat denaturation is irreversible.",
                  "แบบจำลองที่ 37 °C วิธีธัญพืชใช้แป้งสมมูลที่ pH 5.3 วิธีทั่วไปใช้ pH 7 อนุภาคใช้แสดงการชน ค่าตัวเลขมาจากสมการจลนศาสตร์ที่อินทิเกรตตามเวลา การเสียสภาพจากความร้อนย้อนกลับไม่ได้",
                )}
              </p>
              <p>
                {t(
                  "GA₃ dose and β-amylase pretreatment changes recalculate a fresh sample at the displayed time. Inactivation is idealized. Compare with the zero-dose group to estimate the induced increment.",
                  "เมื่อเปลี่ยนปริมาณ GA₃ หรือการยับยั้งบีตาอะไมเลส จะคำนวณตัวอย่างใหม่ที่เวลาบ่มเดิม โดยสมมติว่ายับยั้งได้สมบูรณ์ เปรียบเทียบกับกลุ่มไม่เติม GA₃ เพื่อหากิจกรรมที่เพิ่มขึ้น",
                )}
              </p>
              <p>
                Kₘ = 2 mM · Kᵢ = 1 mM · kcat = 2 s⁻¹ · pKₐ ={" "}
                {p.assay === "classic" ? "6, 8" : "4.3, 6.3"}
              </p>
            </>
          )}
        </Modal>
      )}
      {toast !== 0 && (
        <button
          className="toast"
          onClick={() => {
            notify(0);
            navigate(2);
          }}
        >
          <Check />
          {t("Recorded in notebook", "เพิ่มลงสมุดบันทึกแล้ว")} ({rows.length})
        </button>
      )}
    </Language.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

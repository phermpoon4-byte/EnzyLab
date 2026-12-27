import {
  Component,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Atom, Focus, Pause, Play, RotateCcw } from "lucide-react";
import type { GLViewer, AtomSelectionSpec } from "3dmol";
import { Language, useText } from "../ui";
import { ga3Specs, groups, type GroupKey } from "../data/ga3Sdf";
import { loadStructure, type Structure } from "./structures";
import { SignalingDiagram } from "./SignalingDiagram";

type Style = "default" | "surface" | "stick";
type FocusKey = "all" | GroupKey | "pocket";
type ViewerState = {
  viewer: GLViewer;
  initial: ReturnType<GLViewer["getView"]>;
  live: boolean;
};
const groupKeys = Object.keys(groups) as GroupKey[];
const ligand = { resn: "GA3" };
const protein = { hetflag: false };
const pocket: AtomSelectionSpec = {
  ...protein,
  within: { distance: 4.5, sel: ligand },
  byres: true,
};
const site = (key: GroupKey) => ({
  index: groups[key].serials.map((n) => n - 1),
});

function supportsGL() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}
class Boundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
function Viewer({
  mode,
  dark,
  isSpinning,
}: {
  mode: Structure;
  dark: boolean;
  isSpinning: RefObject<boolean>;
}) {
  const thai = useContext(Language),
    t = useText(),
    complex = mode === "complex";
  const host = useRef<HTMLDivElement>(null);
  const [webgl] = useState(supportsGL);
  const [loaded, setLoaded] = useState<ViewerState | null>(null);
  const [failed, setFailed] = useState(false);
  const [style, setStyle] = useState<Style>("default");
  const [focus, setFocus] = useState<FocusKey>("all");
  const [spin, setSpin] = useState(isSpinning.current);
  const [reset, home] = useState(0);
  const [surfaceError, setSurfaceError] = useState(false);
  const [generating, setGenerating] = useState(false);
  useEffect(() => {
    if (!webgl) return;
    const el = host.current!;
    const controller = new AbortController();
    let viewer: GLViewer | undefined;
    function fail() {
      if (!controller.signal.aborted) setFailed(true);
    }
    async function open() {
      const [lib, model] = await Promise.all([
        import("3dmol"),
        loadStructure(mode, controller.signal),
      ]);
      if (controller.signal.aborted) return;
      // A one-cell grid gives the viewer its own WebGL canvas. In 3Dmol 3.0
      // the shared OffscreenCanvas can retain attributes of a disposed model.
      viewer = lib.createViewer(el, {
        rows: 1,
        cols: 1,
        row: 0,
        col: 0,
        autoDestroy: false,
        upscale: false,
        cartoonQuality: 6,
      });
      viewer.getCanvas().addEventListener("webglcontextlost", fail);
      viewer.addModel(model.data, mode === "complex" ? "pdb" : "sdf", {
        keepH: true,
      });
      if (!viewer.selectedAtoms(mode === "complex" ? ligand : {}).length)
        throw new Error("No atoms");
      viewer.zoomTo().zoom(mode === "complex" ? 1.08 : 1.16);
      const initial = viewer.getView();
      viewer.spin(isSpinning.current ? "y" : false, 0.42);
      setLoaded({ viewer, initial, live: model.live });
    }
    void open().catch(fail);
    return () => {
      controller.abort();
      if (viewer) {
        viewer.getCanvas().removeEventListener("webglcontextlost", fail);
        viewer.spin(false);
        viewer.destroy();
      }
    };
  }, [mode, webgl, isSpinning]);
  useEffect(() => {
    if (!loaded) return;
    loaded.viewer.setBackgroundColor(dark ? "#101e35" : "#edf5ff", 1).render();
  }, [dark, loaded]);
  useEffect(() => {
    if (!loaded) return;
    const v = loaded.viewer;

    v.setStyle({}, {});
    if (complex) {
      if (focus === "pocket") {
        // Only nearby residues should obscure the ligand in the pocket view.
        v.setStyle(protein, {});
      } else if (style === "stick")
        v.setStyle(protein, { stick: { radius: 0.12, colorscheme: "Jmol" } });
      else {
        v.setStyle(
          { chain: "A", hetflag: false },
          { cartoon: { color: "#4387e6" } },
        );
        v.setStyle(
          { chain: "B", hetflag: false },
          { cartoon: { color: "#ed9431" } },
        );
      }
      v.setStyle(ligand, {
        stick: { radius: 0.23, colorscheme: "greenCarbon" },
        sphere: { scale: 0.24, colorscheme: "greenCarbon" },
      });
    } else {
      v.setStyle(
        {},
        {
          stick: {
            radius: style === "stick" ? 0.2 : 0.14,
            colorscheme: "Jmol",
          },
          ...(style === "stick"
            ? {}
            : { sphere: { scale: 0.3, colorscheme: "Jmol" } }),
        },
      );
    }
    v.render();
  }, [loaded, style, complex, focus]);
  const pocketSurface = focus === "pocket";
  useEffect(() => {
    if (!loaded || style !== "surface") return;
    const v = loaded.viewer;
    let current = true;
    setSurfaceError(false);
    setGenerating(true);

    const selection = complex ? (pocketSurface ? pocket : protein) : {};
    const task: Promise<number> = v.addSurface(
      "VDW",
      { opacity: complex ? 0.55 : 0.72, colorscheme: "Jmol" },
      selection,
    );
    task
      .then(() => {
        if (current) {
          setGenerating(false);
          v.render();
        }
      })
      .catch(() => {
        if (current) {
          setGenerating(false);
          setSurfaceError(true);
        }
      });
    return () => {
      current = false;
      if (!v.isDestroyed()) v.removeAllSurfaces();
    };
  }, [loaded, style, complex, pocketSurface]);
  useEffect(() => {
    if (!loaded) return;
    const v = loaded.viewer;
    v.removeAllLabels();
    if (focus === "pocket") {
      v.addStyle(pocket, { stick: { radius: 0.13, colorscheme: "Jmol" } });
      v.zoomTo(ligand).zoom(0.66);
      v.addLabel(
        "GA₃",
        {
          fontSize: 14,
          backgroundColor: "#03795a",
          screenOffset: { x: 30, y: 45 },
        },
        ligand,
      );
    } else if (focus !== "all") {
      const group = groups[focus];
      const selection = site(focus);
      v.addStyle(selection, {
        stick: { color: group.color, radius: 0.22 },
        sphere: { color: group.color, scale: 0.38 },
      });
      v.zoomTo(selection).zoom(0.78);
      const label = focus === "lactone" && thai ? "γ-แลกโทน" : group.label;
      // GLViewer derives label anchors from the current model's selected atoms.
      const anchors =
        focus === "hydroxyl"
          ? [{ index: [1, 42, 13] }, { index: [2, 45, 19] }]
          : [selection];
      for (const anchor of anchors)
        v.addLabel(
          label,
          {
            font: "Sarabun, sans-serif",
            fontSize: 14,
            backgroundColor: group.color,
            screenOffset: { x: 0, y: 30 },
            borderThickness: 0,
          },
          anchor,
        );
    } else {
      v.setView(loaded.initial);
    }
    v.render();
  }, [focus, loaded, reset, style, thai]);
  const status = !webgl
    ? t("WebGL unavailable", "ไม่มี WebGL")
    : failed
      ? t("Unavailable", "โหลดไม่ได้")
      : !loaded
        ? t("Loading", "กำลังโหลด")
        : loaded.live
          ? t("Live", "ออนไลน์")
          : t("Offline copy", "สำเนาออฟไลน์");
  const toggle = () => {
    isSpinning.current = !isSpinning.current;
    setSpin(isSpinning.current);
    loaded?.viewer.spin(isSpinning.current ? "y" : false, 0.42);
  };
  const descriptions = {
    all: t(
      "Select a functional group to locate its atoms and explore its chemistry.",
      "เลือกหมู่ฟังก์ชันเพื่อดูตำแหน่งอะตอมและสมบัติทางเคมี",
    ),
    carboxyl: t(
      "The C-7 carboxylic acid has pKa ≈ 4.1. Above this pH the carboxylate form predominates.",
      "หมู่คาร์บอกซิลที่ C-7 มี pKa ประมาณ 4.1 ที่ pH สูงกว่านี้ส่วนใหญ่จะอยู่ในรูปคาร์บอกซิเลต",
    ),
    hydroxyl: t(
      "The C-3 β-OH and C-13 hydroxyl groups can form hydrogen bonds and influence recognition by the receptor.",
      "หมู่ไฮดรอกซิลที่ C-3 ตำแหน่งบีตาและ C-13 สร้างพันธะไฮโดรเจนและมีผลต่อการจดจำของตัวรับ",
    ),
    lactone: t(
      "The γ-lactone is a cyclic ester. Hydrolysis can open the ring and reduce hormonal activity.",
      "วง γ-แลกโทนเป็นเอสเทอร์วงแหวน ปฏิกิริยาไฮโดรลิซิสอาจเปิดวงและลดฤทธิ์ของฮอร์โมน",
    ),
    pocket: t(
      "Residues within 4.5 Å of GA₃ are shown as sticks. The bound hormone sits beneath the receptor lid.",
      "แสดงกรดอะมิโนที่อยู่ภายในระยะ 4.5 Å จาก GA₃ เป็นแท่ง ฮอร์โมนอยู่ใต้ฝาปิดของตัวรับ",
    ),
  };
  return (
    <div className="structure-grid">
      <div className="structure-stage card">
        <div className="row flex-wrap">
          <div className="chips">
            {(["default", "surface", "stick"] as const).map((key, i) => (
              <button
                key={key}
                aria-pressed={style === key}
                disabled={failed || !webgl}
                onClick={() => setStyle(key)}
              >
                {
                  [
                    complex
                      ? t("Cartoon", "ริบบิ้น")
                      : t("Ball & Stick", "ลูกบอลและแท่ง"),
                    t("VDW Surface", "ผิวแวนเดอร์วาลส์"),
                    t("Stick", "แท่ง"),
                  ][i]
                }
              </button>
            ))}
          </div>
          <span
            className={"source-state " + (loaded?.live ? "online" : "")}
            role="status"
          >
            {status}
          </span>
        </div>
        <div className="model-holder">
          <div className="mol-canvas" ref={host} />
          {(!webgl || failed || !loaded) && (
            <p className="model-message">
              {!webgl
                ? t(
                    "WebGL 2 is unavailable. Explore the group notes, signaling steps and linked structures below.",
                    "อุปกรณ์นี้ไม่มี WebGL 2 ยังอ่านคำอธิบายหมู่ฟังก์ชัน ลำดับสัญญาณ และแหล่งอ้างอิงได้",
                  )
                : failed
                  ? t(
                      "The structure could not be displayed. Switch models to retry.",
                      "แสดงโครงสร้างไม่ได้ ลองสลับแบบจำลองเพื่อโหลดอีกครั้ง",
                    )
                  : t("Loading coordinates…", "กำลังโหลดพิกัด…")}
            </p>
          )}
          {style === "surface" && (generating || surfaceError) && (
            <small className="surface-note" role="status">
              {surfaceError
                ? t("Surface unavailable", "ไม่สามารถสร้างผิวได้")
                : t("Building surface…", "กำลังสร้างผิว…")}
            </small>
          )}
        </div>
        <div className="row flex-wrap">
          <p>{t("Drag to rotate · Pinch to zoom", "ลากเพื่อหมุน · จีบนิ้วเพื่อซูม")}</p>
          <div className="chips">
            <button
              disabled={!webgl || failed}
              aria-pressed={spin}
              onClick={toggle}
            >
              {spin ? <Pause /> : <Play />}
              {spin ? t("Pause spin", "หยุดหมุน") : t("Spin", "หมุน")}
            </button>
            <button
              disabled={!loaded}
              onClick={() => {
                setFocus("all");
                home((n) => n + 1);
              }}
            >
              <RotateCcw />
              {t("Reset View", "คืนมุมมอง")}
            </button>
          </div>
        </div>
      </div>
      <aside className="card stack molecule-info">
        <h2>
          <Atom />
          {complex
            ? "GID1A · GA₃ · DELLA"
            : t("Gibberellic acid", "กรดจิบเบอเรลลิก")}
        </h2>
        {complex ? (
          <>
            <p>RCSB PDB 2ZSH · 1.80 Å</p>
            <p>
              {t(
                "In this Arabidopsis crystal structure, blue marks the GID1A receptor, orange the GAI fragment of DELLA and green the GA₃ ligand.",
                "ในโครงสร้างผลึกของอะราบิดอปซิสนี้ สีน้ำเงินคือตัวรับ GID1A สีส้มคือส่วนของโปรตีน GAI ในกลุ่ม DELLA และสีเขียวคือลิแกนด์ GA₃",
              )}
            </p>
            <button
              className="primary"
              disabled={!loaded}
              onClick={() => {
                setFocus("pocket");
                home((n) => n + 1);
              }}
            >
              <Focus />
              {t("Focus GA3 Pocket", "ขยายบริเวณจับ GA₃")}
            </button>
            {focus === "pocket" && (
              <p className="insight">{descriptions.pocket}</p>
            )}
          </>
        ) : (
          <>
            <dl className="specs">
              {[
                ["PubChem CID", ga3Specs.cid],
                [t("Formula", "สูตรโมเลกุล"), ga3Specs.formula],
                [t("Molar mass", "มวลโมลาร์"), ga3Specs.mw + " g/mol"],
                ["CAS", ga3Specs.cas],
                ["pKa", ga3Specs.pKa],
                ["PDB", ga3Specs.pdb],
              ].map(([key, value]) => (
                <div className="row" key={key}>
                  <dt>{key}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            <h3>{t("Functional groups", "หมู่ฟังก์ชัน")}</h3>
            <div className="chips">
              <button
                aria-pressed={focus === "all"}
                onClick={() => setFocus("all")}
              >
                {t("All", "ทั้งหมด")}
              </button>
              {groupKeys.map((k) => (
                <button
                  key={k}
                  aria-pressed={focus === k}
                  onClick={() => setFocus(k)}
                >
                  <i style={{ background: groups[k].color }} />
                  {k === "lactone"
                    ? t("γ-Lactone", "γ-แลกโทน")
                    : groups[k].label}
                </button>
              ))}
            </div>
            <p className="insight">{descriptions[focus]}</p>
          </>
        )}
      </aside>
    </div>
  );
}
export default function MolecularLab({ dark }: { dark: boolean }) {
  const t = useText(),
    [mode, switchMode] = useState<Structure>("ga3");
  const top = useRef<HTMLDivElement>(null);
  const isSpinning = useRef(true);
  return (
    <div className="stack" ref={top}>
      <div className="model-switch chips">
        <button aria-pressed={mode === "ga3"} onClick={() => switchMode("ga3")}>
          GA₃ · PubChem CID 6466
        </button>
        <button
          aria-pressed={mode === "complex"}
          onClick={() => switchMode("complex")}
        >
          {t("GID1A–GA₃–DELLA complex", "คอมเพล็กซ์ GID1A–GA₃–DELLA")} · 2ZSH
        </button>
      </div>
      <Boundary
        key={mode}
        fallback={
          <p className="card">
            {t(
              "Viewer unavailable. Explore signaling below.",
              "ไม่สามารถเปิดภาพสามมิติได้ ศึกษาการส่งสัญญาณด้านล่าง",
            )}
          </p>
        }
      >
        <Viewer mode={mode} dark={dark} isSpinning={isSpinning} />
      </Boundary>
      <SignalingDiagram
        jump={() => {
          switchMode("complex");
          top.current?.scrollIntoView({ block: "start" });
        }}
      />
    </div>
  );
}

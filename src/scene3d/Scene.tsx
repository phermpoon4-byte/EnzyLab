import {
  useState,
  useContext,
  useCallback,
  lazy,
  Suspense,
  useEffect,
  Component,
  type ReactNode,
} from "react";
import {
  Box,
  Orbit,
  Maximize,
  Minimize,
  Timer,
  Rotate3d,
  Focus,
  RotateCcw,
} from "lucide-react";
import { useText, Language } from "../ui";
import type { Reading } from "../analysis/records";
import type { Device } from "./World";
const World = lazy(() => import("./World"));
class Boundary extends Component<
  { children: ReactNode; fail: () => void },
  { error: boolean }
> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  componentDidCatch() {
    this.props.fail();
  }
  render() {
    return this.state.error ? null : this.props.children;
  }
}
function supportsGL() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}
export function Scene({
  data,
  onDevice,
  restart,
}: {
  data: Reading;
  onDevice: (id: Device) => void;
  restart: () => void;
}) {
  const t = useText(),
    thai = useContext(Language);
  const [ready, setReady] = useState(false);
  const [gl, setGL] = useState<boolean | null>(null);
  useEffect(() => {
    // Paint interactive HTML first, especially after a mobile QR scan.
    const id = requestAnimationFrame(() => setGL(supportsGL()));
    return () => cancelAnimationFrame(id);
  }, []);
  const fail = useCallback(() => setGL(false), []);
  const [molecules, mode] = useState(false);
  const [reset, home] = useState(0);
  const [large, expand] = useState(false);
  useEffect(() => {
    if (!large) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]"))
        expand(false);
    };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [large]);
  const label = large
    ? t("Exit full screen", "ย่อหน้าจอ")
    : t("Full screen", "เต็มหน้าจอ");
  const clock = [Math.floor(data.seconds / 60), Math.floor(data.seconds % 60)]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
  return (
    <div className="scene-frame">
      <section
        aria-busy={gl !== false && !ready}
        className={
          "scene " + (large ? "large " : "") + (molecules ? "molecular" : "")
        }
      >
        {gl === null ? (
          <div className="still" aria-hidden="true" />
        ) : gl ? (
          <Boundary fail={fail}>
            <Suspense fallback={null}>
              <World
                {...{
                  data,
                  thai,
                  molecules,
                  reset,
                  onDevice,
                  onReady: () => setReady(true),
                  onFail: fail,
                }}
              />
            </Suspense>
          </Boundary>
        ) : molecules ? (
          <div className="fallback-text">
            {t(
              "3D particles require WebGL 2. Your measurements are still active.",
              "การแสดงอนุภาคต้องใช้ WebGL 2 ยังวัดผลได้ตามปกติ",
            )}
          </div>
        ) : (
          <div className="still">
            <span>
              2D · {data.temp} °C · {data.od.toFixed(3)} AU
            </span>
          </div>
        )}
        {gl && !molecules && !ready && (
          <div className="still pointer-events-none" aria-hidden="true" />
        )}
        <div className="hud tabs">
          <button aria-pressed={!molecules} onClick={() => mode(false)}>
            <Box />
            {t("Lab Bench", "โต๊ะทดลอง")}
          </button>
          <button aria-pressed={molecules} onClick={() => mode(true)}>
            <Orbit />
            {t("Molecular View", "มุมมองโมเลกุล")}
          </button>
        </div>
        <div className="hud view-tools">
          {gl && (
            <button
              title={t("Reset view", "คืนมุมกล้อง")}
              aria-label={t("Reset view", "คืนมุมกล้อง")}
              onClick={() => home(reset + 1)}
            >
              <Focus />
            </button>
          )}
          <button
            title={label}
            aria-label={label}
            onClick={() => expand(!large)}
          >
            {large ? <Minimize /> : <Maximize />}
          </button>
        </div>
        {molecules ? (
          <div className="hud legend">
            <span>{t("Enzyme", "เอนไซม์")}</span>
            <span>{t("Substrate", "ซับสเตรต")}</span>
            {data.mode !== "None" && <span>{t("Inhibitor", "ตัวยับยั้ง")}</span>}
          </div>
        ) : gl ? (
          <div className="hint">
            <Rotate3d />
            {t("Drag to rotate", "ลากเพื่อหมุน")} <b>·</b>{" "}
            {t("Pinch or scroll to zoom", "จีบหรือเลื่อนเพื่อซูม")}
          </div>
        ) : null}
        <div className="hud clock">
          <Timer />
          <time>{clock}</time>
          <button
            title={t("New sample at 0 s", "เริ่มตัวอย่างใหม่ที่ 0 วินาที")}
            aria-label={t("New sample at 0 s", "เริ่มตัวอย่างใหม่ที่ 0 วินาที")}
            onClick={restart}
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </section>
    </div>
  );
}

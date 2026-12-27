import {
  createContext,
  lazy,
  Suspense,
  useContext,
  useRef,
  useLayoutEffect,
  type ReactNode,
  type CSSProperties,
} from "react";
import { X, ChevronDown } from "lucide-react";

export const Language = createContext(false);
export function useText() {
  const thai = useContext(Language);
  return (en: string, th: string) => (thai ? th : en);
}
const MathFormula = lazy(() => import("./Formula"));
export function Formula({ tex }: { tex: string }) {
  return (
    <Suspense
      fallback={
        <div className="formula" aria-busy="true">
          …
        </div>
      }
    >
      <MathFormula tex={tex} />
    </Suspense>
  );
}
export function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = useText();
  useLayoutEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-label={title}
    >
      <section>
        <div className="row">
          <h2>{title}</h2>
          <button
            aria-label={t("Close", "ปิด")}
            className="icon"
            onClick={close}
          >
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
export function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  children: ReactNode;
}) {
  return (
    <div className="select">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {children}
      </select>
      <ChevronDown size={17} />
    </div>
  );
}
export function Slider({
  title,
  value,
  unit = "",
  color = "#2964f6",
  min,
  max,
  step = 1,
  change,
  icon,
}: {
  title: string;
  value: number;
  unit?: string;
  color?: string;
  min: number;
  max: number;
  step?: number;
  change: (v: number) => void;
  icon?: ReactNode;
}) {
  return (
    <label
      className="slider"
      style={
        {
          "--color": color,
          "--progress": ((value - min) * 100) / (max - min) + "%",
        } as CSSProperties
      }
    >
      <span className="row">
        <span className="flex items-center gap-2">
          {icon}
          {title}
        </span>
        <output>
          {value.toFixed(step < 0.1 ? 2 : step < 1 ? 1 : 0)} {unit}
        </output>
      </span>
      <input
        type="range"
        aria-label={title}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => change(e.target.valueAsNumber)}
      />
    </label>
  );
}
export function Toggle({
  label,
  value,
  change,
}: {
  label: string;
  value: boolean;
  change: (v: boolean) => void;
}) {
  return (
    <label className="row toggle">
      {label}
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => change(e.target.checked)}
      />
    </label>
  );
}

import "./inspector-ui.css";
import {
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { ChevronDown } from "lucide-react";

function decimalsOf(step: number) {
  const text = String(step);
  return text.includes(".") ? text.split(".")[1].length : 0;
}

/**
 * Kolom angka ala Figma: label di dalam kolom (atau di baris sendiri), satuan di dalam kolom,
 * ketik nilai, panah atas/bawah (Shift = 10 langkah), seret label ke kiri/kanan untuk mengubah
 * nilai, dan daftar preset yang muncul saat kolom disorot.
 *
 * - `variant="prefix"` (bawaan): label singkat ("X", "Aa") tampil di dalam kolom.
 * - `rowLabel`: label panjang tampil di kiri, kolom angka di kanan. Labelnya tetap bisa diseret.
 */
export function NumberField({
  label,
  rowLabel,
  prefix,
  value,
  min,
  max,
  step = 1,
  unit,
  presets,
  placeholder,
  resetLabel,
  onChange,
  onReset,
  keepEditorFocus = false,
  className,
}: {
  label: string;
  rowLabel?: ReactNode;
  /** Isi penanda di dalam kolom. Bawaannya `label`. */
  prefix?: ReactNode;
  value: number | null;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  presets?: number[];
  placeholder?: string;
  resetLabel?: string;
  onChange: (value: number) => void;
  onReset?: () => void;
  keepEditorFocus?: boolean;
  className?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const scrub = useRef<{ x: number; value: number } | null>(null);
  const decimals = decimalsOf(step);
  const clamp = (next: number) =>
    Math.max(min, Math.min(max, Number((Math.round(next / step) * step).toFixed(decimals))));
  const current = value ?? (placeholder ? Number(placeholder) : min);
  const keepFocus = keepEditorFocus
    ? { onMouseDown: (event: React.MouseEvent) => event.preventDefault() }
    : {};

  const commit = () => {
    if (draft === null) return;
    const parsed = Number(draft.replace(",", "."));
    setDraft(null);
    if (Number.isFinite(parsed) && draft.trim() !== "") onChange(clamp(parsed));
  };

  const startScrub = (event: ReactPointerEvent<HTMLElement>) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    scrub.current = { x: event.clientX, value: current };
  };
  const moveScrub = (event: ReactPointerEvent<HTMLElement>) => {
    if (!scrub.current) return;
    const multiplier = event.shiftKey ? 5 : 1;
    const delta = Math.round((event.clientX - scrub.current.x) / 3) * step * multiplier;
    const next = clamp(scrub.current.value + delta);
    if (next !== current) onChange(next);
  };
  const endScrub = (event: ReactPointerEvent<HTMLElement>) => {
    scrub.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };
  const scrubProps = {
    title: "Seret ke kiri atau kanan untuk mengubah nilai",
    onPointerDown: startScrub,
    onPointerMove: moveScrub,
    onPointerUp: endScrub,
    onPointerCancel: endScrub,
  };

  const field = (
    <div className={["pbi-num", rowLabel ? "is-plain" : "", className].filter(Boolean).join(" ")}>
      {!rowLabel && (
        <span className="pbi-num-prefix" {...scrubProps}>
          {prefix ?? label}
        </span>
      )}
      <input
        type="text"
        inputMode="decimal"
        aria-label={label}
        placeholder={placeholder}
        value={draft ?? (value === null ? "" : String(value))}
        onChange={(event) => setDraft(event.target.value)}
        onFocus={(event) => event.target.select()}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            commit();
          } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            const direction = event.key === "ArrowUp" ? 1 : -1;
            setDraft(null);
            onChange(clamp(current + (event.shiftKey ? 10 : 1) * step * direction));
          } else if (event.key === "Escape") {
            setDraft(null);
          }
        }}
      />
      {unit && <span className="pbi-num-unit">{unit}</span>}
      {(presets || onReset) && (
        <div className="pbi-num-presets">
          <button
            type="button"
            aria-label={`Pilihan ${label}`}
            aria-expanded={open}
            {...keepFocus}
            onClick={() => setOpen((state) => !state)}
          >
            <ChevronDown size={12} />
          </button>
          {open && (
            <ul role="listbox" aria-label={`Preset ${label}`}>
              {onReset && (
                <li>
                  <button
                    type="button"
                    {...keepFocus}
                    onClick={() => {
                      onReset();
                      setOpen(false);
                    }}
                  >
                    {resetLabel ?? "Bawaan"}
                  </button>
                </li>
              )}
              {presets?.map((preset) => (
                <li key={preset}>
                  <button
                    type="button"
                    aria-selected={preset === value}
                    {...keepFocus}
                    onClick={() => {
                      onChange(preset);
                      setOpen(false);
                    }}
                  >
                    {preset}
                    {unit}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );

  if (!rowLabel) return field;
  return (
    <div className="pbi-row">
      <span className="pbi-row-label is-scrub" {...scrubProps}>
        {rowLabel}
      </span>
      {field}
    </div>
  );
}

/** Baris label di kiri dan kontrol di kanan (select, toggle, dan sebagainya). */
export function ControlRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="pbi-row">
      <span className="pbi-row-label">{label}</span>
      <div className="pbi-row-control">{children}</div>
    </div>
  );
}

/** Baris pilihan warna: kotak warna dan kode hex di dalam satu kolom. */
export function ColorRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <ControlRow label={label}>
      <label className="pbi-color">
        <input type="color" aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} />
        <span>{value.toUpperCase()}</span>
      </label>
    </ControlRow>
  );
}

/** Baris saklar nyala/mati. */
export function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="pbi-toggle">
      <span className="pbi-row-label">{label}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span className="pbi-toggle-track" aria-hidden="true" />
    </label>
  );
}

/** Pilihan satu dari beberapa dalam satu deretan tombol. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: ReactNode; title: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="pbi-seg" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          type="button"
          key={option.value}
          title={option.title}
          aria-label={option.title}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Nama properti di atas, dua kolom angka (X dan Y) di bawahnya. */
export function PairRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="pbi-pair-row">
      <span className="pbi-row-label">{label}</span>
      <div className="pbi-pair">{children}</div>
    </div>
  );
}

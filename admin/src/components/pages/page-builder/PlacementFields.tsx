import { useContext, useRef, useState } from "react";
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  Lock,
  LockOpen,
  MoveHorizontal,
} from "lucide-react";
import { PAGE_GRID, type PageLayoutMode } from "@/features/pages/page-layout";
import { NumberField } from "./typography-controls";
import { PlacementBoundsContext } from "./placement-bounds";

export type Placement = { x: number; y: number; w: number; h: number };

const MAX_ROWS = 500;

/**
 * Panel posisi dan ukuran blok ala Figma: rata, kolom X/Y/W/H yang bisa digeser,
 * keterangan piksel, dan kunci proporsi. Semua nilai tetap berupa satuan grid section.
 */
export function PlacementFields({
  placement,
  layoutMode,
  onChange,
}: {
  placement: Placement;
  layoutMode: PageLayoutMode;
  onChange: (placement: Placement) => void;
}) {
  const { rows } = useContext(PlacementBoundsContext);
  const columns = layoutMode === "mobile" ? PAGE_GRID.mobileColumns : PAGE_GRID.columns;
  const [locked, setLocked] = useState(false);
  const ratio = useRef(1);
  const maxY = Math.max(0, MAX_ROWS - 1 - placement.h);
  const pxWidth = (cells: number) => cells * PAGE_GRID.columnPitch - PAGE_GRID.gap;
  const pxHeight = (cells: number) => cells * PAGE_GRID.rowPitch - PAGE_GRID.gap;

  const toggleLock = () => {
    ratio.current = pxWidth(placement.w) / pxHeight(placement.h);
    setLocked((value) => !value);
  };

  const clampW = (w: number) => Math.max(1, Math.min(columns, Math.round(w)));
  const clampH = (h: number) => Math.max(1, Math.min(200, Math.round(h)));

  const setWidth = (value: number) => {
    const w = clampW(value);
    const h = locked
      ? clampH((pxWidth(w) / ratio.current + PAGE_GRID.gap) / PAGE_GRID.rowPitch)
      : placement.h;
    onChange({ ...placement, w, h, x: Math.min(placement.x, columns - w) });
  };
  const setHeight = (value: number) => {
    const h = clampH(value);
    const w = locked
      ? clampW((pxHeight(h) * ratio.current + PAGE_GRID.gap) / PAGE_GRID.columnPitch)
      : placement.w;
    onChange({ ...placement, w, h, x: Math.min(placement.x, columns - w) });
  };

  const alignButtons: {
    label: string;
    icon: typeof AlignStartVertical;
    disabled?: boolean;
    apply: () => Partial<Placement>;
  }[] = [
    { label: "Rata kiri", icon: AlignStartVertical, apply: () => ({ x: 0 }) },
    {
      label: "Rata tengah horizontal",
      icon: AlignCenterVertical,
      apply: () => ({ x: Math.floor((columns - placement.w) / 2) }),
    },
    { label: "Rata kanan", icon: AlignEndVertical, apply: () => ({ x: columns - placement.w }) },
    { label: "Rata atas", icon: AlignStartHorizontal, apply: () => ({ y: 0 }) },
    {
      label: "Rata tengah vertikal",
      icon: AlignCenterHorizontal,
      disabled: rows === null,
      apply: () => ({ y: Math.max(0, Math.floor(((rows ?? 0) - placement.h) / 2)) }),
    },
    {
      label: "Rata bawah",
      icon: AlignEndHorizontal,
      disabled: rows === null,
      apply: () => ({ y: Math.max(0, (rows ?? 0) - placement.h) }),
    },
  ];

  return (
    <div className="page-builder-placement">
      <div className="page-builder-placement-align" role="group" aria-label="Ratakan blok di section">
        {alignButtons.map(({ label, icon: Icon, disabled, apply }) => (
          <button
            type="button"
            key={label}
            title={label}
            aria-label={label}
            disabled={disabled}
            onClick={() => onChange({ ...placement, ...apply() })}
          >
            <Icon size={15} />
          </button>
        ))}
        <button
          type="button"
          title="Penuh lebar section"
          aria-label="Penuh lebar section"
          onClick={() => onChange({ ...placement, x: 0, w: columns })}
        >
          <MoveHorizontal size={15} />
        </button>
      </div>
      <div className="page-builder-placement-grid">
        <NumberField
          label="X"
          unit="kol"
          value={placement.x}
          min={0}
          max={columns - placement.w}
          onChange={(x) => onChange({ ...placement, x })}
        />
        <NumberField
          label="Y"
          unit="bar"
          value={placement.y}
          min={0}
          max={maxY}
          onChange={(y) => onChange({ ...placement, y })}
        />
        <NumberField label="W" unit="kol" value={placement.w} min={1} max={columns} onChange={setWidth} />
        <NumberField label="H" unit="bar" value={placement.h} min={1} max={200} onChange={setHeight} />
      </div>
      <div className="page-builder-placement-foot">
        <button
          type="button"
          className={`page-builder-placement-lock ${locked ? "is-active" : ""}`}
          aria-pressed={locked}
          onClick={toggleLock}
        >
          {locked ? <Lock size={13} /> : <LockOpen size={13} />}
          Kunci proporsi
        </button>
        {layoutMode === "desktop" && (
          <span>
            ≈ {pxWidth(placement.w)} × {pxHeight(placement.h)} px
          </span>
        )}
      </div>
    </div>
  );
}

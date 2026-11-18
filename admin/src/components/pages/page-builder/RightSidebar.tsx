import { useState, type ReactNode } from "react";
import { X } from "lucide-react";
import type { PageBuilderBlock, PageLayoutMode } from "@/features/pages/page-layout";

export function RightSidebar({
  title,
  onClose,
  children,
  block,
  layoutMode,
  onPlacementChange,
  closable = true,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  block?: PageBuilderBlock;
  layoutMode?: PageLayoutMode;
  onPlacementChange?: (placement: { x: number; y: number; w: number; h: number }) => void;
  closable?: boolean;
}) {
  const placement = block && layoutMode === "mobile" ? block.mobile : block;
  const placementVersion = JSON.stringify([
    block?.id,
    layoutMode,
    placement?.x,
    placement?.y,
    placement?.w,
    placement?.h,
  ]);
  const [placementDraftState, setPlacementDraftState] = useState<{
    version: string;
    values: Partial<Record<"x" | "y" | "w" | "h", string>>;
  }>({ version: "", values: {} });
  const placementDrafts: Partial<Record<"x" | "y" | "w" | "h", string>> =
    placementDraftState.version === placementVersion
      ? placementDraftState.values
      : {};

  const commitPlacement = (key: "x" | "y" | "w" | "h") => {
    if (!placement || !onPlacementChange) return;
    const rawValue = placementDrafts[key];
    if (rawValue === undefined) return;

    const parsed = Number(rawValue);
    const minimum = key === "w" || key === "h" ? 1 : 0;
    if (rawValue.trim() && Number.isFinite(parsed)) {
      onPlacementChange({
        x: placement.x,
        y: placement.y,
        w: placement.w,
        h: placement.h,
        [key]: Math.max(minimum, Math.round(parsed)),
      });
    }

    setPlacementDraftState((state) => {
      const drafts = state.version === placementVersion ? state.values : {};
      const { [key]: _draft, ...remaining } = drafts;
      return { version: placementVersion, values: remaining };
    });
  };

  return (
    <aside className="page-builder-right-sidebar" aria-label={title}>
      <header className="page-builder-right-sidebar-header">
        <h2>{title}</h2>
        {closable && <button type="button" aria-label="Tutup panel" onClick={onClose}><X size={16} /></button>}
      </header>
      {children}
      {block && placement && onPlacementChange && (
        <details className="page-builder-right-sidebar-layout">
          <summary>Posisi &amp; ukuran</summary>
          <p className="page-builder-right-sidebar-layout-hint">
            Nilai menggunakan satuan grid.
          </p>
          <div>
            {(
              [
                ["x", "Kolom"],
                ["y", "Baris"],
                ["w", "Lebar"],
                ["h", "Tinggi"],
              ] as ["x" | "y" | "w" | "h", string][]
            ).map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  type="number"
                  min={key === "w" || key === "h" ? 1 : 0}
                  step={1}
                  inputMode="numeric"
                  aria-label={`${label} blok dalam grid`}
                  value={placementDrafts[key] ?? placement[key]}
                  onChange={(event) =>
                    setPlacementDraftState({
                      version: placementVersion,
                      values: {
                        ...placementDrafts,
                        [key]: event.target.value,
                      },
                    })
                  }
                  onBlur={() => commitPlacement(key)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") event.currentTarget.blur();
                  }}
                />
              </label>
            ))}
          </div>
        </details>
      )}
    </aside>
  );
}

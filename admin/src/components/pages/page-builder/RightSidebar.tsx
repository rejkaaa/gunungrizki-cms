import type { ReactNode } from "react";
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
  return (
    <aside className="page-builder-right-sidebar" aria-label={title}>
      <header className="page-builder-right-sidebar-header">
        <h2>{title}</h2>
        {closable && <button type="button" aria-label="Tutup panel" onClick={onClose}><X size={16} /></button>}
      </header>
      {children}
      {block && placement && onPlacementChange && (
        <details className="page-builder-right-sidebar-layout">
          <summary>Posisi dan layout</summary>
          <div>
            {([ ["x", "Kolom"], ["y", "Baris"], ["w", "Lebar"], ["h", "Tinggi"] ] as ["x" | "y" | "w" | "h", string][]).map(([key, label]) => (
              <label key={key}>{label}<input type="number" min={key === "w" || key === "h" ? 1 : 0} value={placement[key]} onChange={(event) => onPlacementChange({ x: placement.x, y: placement.y, w: placement.w, h: placement.h, [key]: Number(event.target.value) })} /></label>
            ))}
          </div>
        </details>
      )}
    </aside>
  );
}

import type { ReactNode } from "react";
import { X } from "lucide-react";
import type { PageBuilderBlock, PageLayoutMode } from "@/features/pages/page-layout";
import type { PageBlockProps } from "@/features/pages/page-layout";
import { PlacementFields } from "./PlacementFields";
import { EntranceFields, hasEntranceFields } from "./EntranceFields";
import { InspectorSection } from "./InspectorSection";

const ENTRANCE_NAMES: Record<string, string> = { fade: "Memudar", rise: "Naik", zoom: "Perbesar" };

function entranceSummary(props: PageBlockProps) {
  const animation = typeof props.animation === "string" ? props.animation : "none";
  return ENTRANCE_NAMES[animation] ?? "Tanpa animasi";
}

export function RightSidebar({
  title,
  onClose,
  children,
  block,
  layoutMode,
  onPlacementChange,
  onPropsChange,
  closable = true,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  block?: PageBuilderBlock;
  layoutMode?: PageLayoutMode;
  onPlacementChange?: (placement: { x: number; y: number; w: number; h: number }) => void;
  /** Dipakai bagian "Animasi masuk" untuk blok yang tidak punya inspector animasi sendiri. */
  onPropsChange?: (partial: PageBlockProps) => void;
  closable?: boolean;
}) {
  const placement = block && layoutMode === "mobile" ? block.mobile : block;
  return (
    <aside className="page-builder-right-sidebar" aria-label={title}>
      <header className="page-builder-right-sidebar-header">
        <h2>{title}</h2>
        {closable && <button type="button" aria-label="Close panel" onClick={onClose}><X size={16} /></button>}
      </header>
      {children}
      {block && placement && onPlacementChange && (
        <InspectorSection
          id="block.position"
          title="Position & size"
          summary={`${placement.w} × ${placement.h}`}
        >
          <PlacementFields
            placement={placement}
            layoutMode={layoutMode ?? "desktop"}
            onChange={onPlacementChange}
          />
        </InspectorSection>
      )}
      {block && onPropsChange && hasEntranceFields(block.component) && (
        <InspectorSection
          id="block.entrance"
          title="Entrance animation"
          defaultOpen={false}
          summary={entranceSummary(block.props)}
        >
          <EntranceFields props={block.props} onChange={onPropsChange} />
        </InspectorSection>
      )}
    </aside>
  );
}

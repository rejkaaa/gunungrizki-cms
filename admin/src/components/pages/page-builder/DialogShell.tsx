import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import { RightSidebar } from "./RightSidebar";
import type { PageBlockProps, PageBuilderBlock, PageLayoutMode } from "@/features/pages/page-layout";

export function DialogShell({
  title,
  onClose,
  children,
  width = "max-w-2xl",
  mode = "dialog",
  block,
  layoutMode,
  onPlacementChange,
  onPropsChange,
  closable,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  width?: string;
  mode?: "dialog" | "inspector" | "drawer";
  block?: PageBuilderBlock;
  layoutMode?: PageLayoutMode;
  onPlacementChange?: (placement: { x: number; y: number; w: number; h: number }) => void;
  onPropsChange?: (partial: PageBlockProps) => void;
  closable?: boolean;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const header = (
    <header className="page-builder-dialog-header">
      <h2>{title}</h2>
      <button type="button" aria-label="Tutup panel" onClick={onClose}>
        <X size={18} />
      </button>
    </header>
  );

  if (mode === "inspector") {
    return (
      <RightSidebar title={title} onClose={onClose} block={block} layoutMode={layoutMode} onPlacementChange={onPlacementChange} onPropsChange={onPropsChange} closable={closable}>{children}</RightSidebar>
    );
  }

  if (mode === "drawer") {
    return (
      <div
        className="page-builder-drawer-backdrop"
        role="presentation"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <section role="dialog" aria-modal="true" aria-label={title} className="page-builder-block-drawer">
          {header}
          {children}
        </section>
      </div>
    );
  }

  return (
    <div
      className="page-builder-dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section role="dialog" aria-modal="true" aria-label={title} className={`page-builder-dialog ${width}`}>
        {header}
        {children}
      </section>
    </div>
  );
}


import { useEffect, useState, type RefObject } from "react";
import { PAGE_GRID, type PageLayoutMode } from "@/features/pages/page-layout";

export type CanvasZoomPreset = "fit" | "100" | "75" | "50";

export function useCanvasZoom(
  scrollRef: RefObject<HTMLElement | null>,
  mode: PageLayoutMode,
  enabled = true,
) {
  const [preset, setPreset] = useState<CanvasZoomPreset>("fit");
  const [availableWidth, setAvailableWidth] = useState(0);
  const artboardWidth =
    mode === "mobile" ? PAGE_GRID.mobileArtboardWidth : PAGE_GRID.artboardWidth;

  useEffect(() => {
    if (!enabled) return;

    const element = scrollRef.current;
    if (!element) return;
    const update = () => setAvailableWidth(element.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [scrollRef, mode, enabled]);

  const zoom =
    preset === "fit"
      ? Math.max(0.25, Math.min(1, (availableWidth - 48) / artboardWidth))
      : Number(preset) / 100;

  return { preset, setPreset, zoom };
}

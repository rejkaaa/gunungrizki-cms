import { useRef, useState } from "react";
import { PAGE_GRID } from "@/features/pages/page-layout";

export function SectionResizeHandle({
  rows,
  onRowsChange,
  onInteractionStart,
  onInteractionEnd,
}: {
  rows: number;
  onRowsChange: (rows: number) => void;
  onInteractionStart: () => void;
  onInteractionEnd: () => void;
}) {
  const [dragging, setDragging] = useState(false);
  const dragStart = useRef<{
    y: number;
    rows: number;
    pointerId: number;
  } | null>(null);

  return (
    <button
      type="button"
      role="separator"
      aria-orientation="horizontal"
      aria-label="Ubah tinggi section dengan menarik ke atas atau bawah"
      aria-valuemin={1}
      aria-valuemax={200}
      aria-valuenow={rows}
      className={`page-builder-section-resize ${dragging ? "is-dragging" : ""}`}
      onPointerDown={(event) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        dragStart.current = {
          y: event.clientY,
          rows,
          pointerId: event.pointerId,
        };
        onInteractionStart();
        setDragging(true);
      }}
      onPointerMove={(event) => {
        const start = dragStart.current;
        if (!start || start.pointerId !== event.pointerId) return;
        const delta = Math.round(
          (event.clientY - start.y) / PAGE_GRID.rowPitch,
        );
        onRowsChange(Math.max(1, Math.min(200, start.rows + delta)));
      }}
      onPointerUp={(event) => {
        if (!dragStart.current) return;
        dragStart.current = null;
        onInteractionEnd();
        setDragging(false);
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
      }}
      onPointerCancel={() => {
        if (dragStart.current) onInteractionEnd();
        dragStart.current = null;
        setDragging(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowDown") onRowsChange(Math.min(200, rows + 1));
        if (event.key === "ArrowUp") onRowsChange(Math.max(1, rows - 1));
      }}
      title={`Tinggi section ${rows} baris`}
    >
      <span />
    </button>
  );
}


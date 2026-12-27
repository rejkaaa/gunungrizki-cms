export type SelectionBox = { id: string; x: number; y: number; w: number; h: number };
export type AlignKind = "left" | "center-x" | "right" | "top" | "center-y" | "bottom";
export type PositionUpdates = Record<string, { x?: number; y?: number }>;

const MAX_ROW = 499;

/** Ratakan blok terpilih terhadap kotak pembatas seluruh pilihan, seperti Figma. */
export function alignBoxes(boxes: SelectionBox[], kind: AlignKind, columns: number): PositionUpdates {
  if (boxes.length < 2) return {};
  const minX = Math.min(...boxes.map((box) => box.x));
  const maxX = Math.max(...boxes.map((box) => box.x + box.w));
  const minY = Math.min(...boxes.map((box) => box.y));
  const maxY = Math.max(...boxes.map((box) => box.y + box.h));
  const updates: PositionUpdates = {};
  for (const box of boxes) {
    if (kind === "left") updates[box.id] = { x: minX };
    else if (kind === "right") updates[box.id] = { x: maxX - box.w };
    else if (kind === "center-x") {
      updates[box.id] = {
        x: Math.max(0, Math.min(columns - box.w, Math.round((minX + maxX) / 2 - box.w / 2))),
      };
    } else if (kind === "top") updates[box.id] = { y: minY };
    else if (kind === "bottom") updates[box.id] = { y: Math.max(0, maxY - box.h) };
    else {
      updates[box.id] = {
        y: Math.max(0, Math.min(MAX_ROW - box.h, Math.round((minY + maxY) / 2 - box.h / 2))),
      };
    }
  }
  return updates;
}

/** Sebar blok dengan jarak sama. Blok paling awal dan paling akhir tidak bergeser. Butuh minimal 3 blok. */
export function distributeBoxes(boxes: SelectionBox[], axis: "x" | "y"): PositionUpdates {
  if (boxes.length < 3) return {};
  const size = axis === "x" ? "w" : "h";
  const sorted = [...boxes].sort((a, b) => a[axis] - b[axis] || a.id.localeCompare(b.id));
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const span = last[axis] + last[size] - first[axis];
  const total = sorted.reduce((sum, box) => sum + box[size], 0);
  const gap = (span - total) / (sorted.length - 1);
  const updates: PositionUpdates = {};
  let cursor = first[axis];
  for (const box of sorted) {
    updates[box.id] = { [axis]: Math.max(0, Math.round(cursor)) };
    cursor += box[size] + gap;
  }
  return updates;
}

/** Batasi pergeseran kelompok supaya tidak ada blok yang keluar dari grid. */
export function clampGroupDelta(
  boxes: Pick<SelectionBox, "x" | "y" | "w">[],
  dx: number,
  dy: number,
  columns: number,
) {
  if (!boxes.length) return { dx: 0, dy: 0 };
  const minX = Math.min(...boxes.map((box) => box.x));
  const maxRight = Math.max(...boxes.map((box) => box.x + box.w));
  const minY = Math.min(...boxes.map((box) => box.y));
  const maxTop = Math.max(...boxes.map((box) => box.y));
  return {
    dx: Math.max(-minX, Math.min(columns - maxRight, dx)),
    dy: Math.max(-minY, Math.min(MAX_ROW - maxTop, dy)),
  };
}

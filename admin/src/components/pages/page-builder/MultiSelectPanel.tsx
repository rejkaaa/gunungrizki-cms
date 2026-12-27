import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  Copy,
  StretchHorizontal,
  StretchVertical,
  Trash2,
} from "lucide-react";
import {
  alignBoxes,
  distributeBoxes,
  type AlignKind,
  type PositionUpdates,
  type SelectionBox,
} from "./selection-math";

const ALIGN_BUTTONS: { kind: AlignKind; label: string; icon: typeof AlignStartVertical }[] = [
  { kind: "left", label: "Rata kiri", icon: AlignStartVertical },
  { kind: "center-x", label: "Rata tengah horizontal", icon: AlignCenterVertical },
  { kind: "right", label: "Rata kanan", icon: AlignEndVertical },
  { kind: "top", label: "Rata atas", icon: AlignStartHorizontal },
  { kind: "center-y", label: "Rata tengah vertikal", icon: AlignCenterHorizontal },
  { kind: "bottom", label: "Rata bawah", icon: AlignEndHorizontal },
];

/** Isi sidebar saat beberapa blok dipilih sekaligus. */
export function MultiSelectPanel({
  boxes,
  columns,
  onApply,
  onDuplicate,
  onDelete,
}: {
  boxes: SelectionBox[];
  columns: number;
  onApply: (updates: PositionUpdates) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="page-builder-multi-panel">
      <p className="page-builder-multi-hint">
        Shift atau Ctrl + klik untuk menambah atau melepas blok. Seret salah satu blok untuk
        menggeser semuanya, atau pakai tombol panah. Esc membatalkan pilihan.
      </p>
      <section>
        <h3>Align</h3>
        <div className="page-builder-placement-align" role="group" aria-label="Ratakan blok terpilih">
          {ALIGN_BUTTONS.map(({ kind, label, icon: Icon }) => (
            <button
              type="button"
              key={kind}
              title={label}
              aria-label={label}
              onClick={() => onApply(alignBoxes(boxes, kind, columns))}
            >
              <Icon size={15} />
            </button>
          ))}
        </div>
      </section>
      <section>
        <h3>Distribute</h3>
        <div className="page-builder-multi-distribute">
          <button
            type="button"
            disabled={boxes.length < 3}
            onClick={() => onApply(distributeBoxes(boxes, "x"))}
          >
            <StretchHorizontal size={15} /> Horizontal
          </button>
          <button
            type="button"
            disabled={boxes.length < 3}
            onClick={() => onApply(distributeBoxes(boxes, "y"))}
          >
            <StretchVertical size={15} /> Vertikal
          </button>
        </div>
        {boxes.length < 3 && (
          <p className="page-builder-multi-hint">Pilih minimal 3 blok untuk menyebar.</p>
        )}
      </section>
      <div className="page-builder-multi-actions">
        <button type="button" onClick={onDuplicate}>
          <Copy size={14} /> Duplikat
        </button>
        <button type="button" className="is-danger" onClick={onDelete}>
          <Trash2 size={14} /> Hapus {boxes.length} blok
        </button>
      </div>
    </div>
  );
}

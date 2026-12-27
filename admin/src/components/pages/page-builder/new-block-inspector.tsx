import { SelectControl } from "@/components/ui/SelectControl";
import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { type PageBlockProps, type PageBuilderBlock, type PageLayoutMode } from "@/features/pages/page-layout";
import { DialogShell } from "./DialogShell";
import { InspectorTabs } from "./InspectorTabs";
import { OfficeLocationsInspector } from "./office-locations-inspector";

type InspectorTab = "content" | "design";

const FEATURE_ICONS = [
  "shield-check", "wallet", "landmark", "badge-check", "clock", "handshake",
  "chart-no-axes-column-increasing", "file-check", "piggy-bank", "circle-help",
  "star", "heart-handshake",
];
const CALLOUT_ICONS = ["info", "triangle-alert", "circle-check", "megaphone", "bell"];

export function NewBlockInspector({
  block,
  onPropsChange,
  onDelete,
  onClose,
  onOpenMedia,
  onPlacementChange,
  layoutMode,
}: {
  block: PageBuilderBlock;
  onPropsChange: (partial: PageBlockProps) => void;
  onDelete: () => void;
  onClose: () => void;
  onOpenMedia: () => void;
  onPlacementChange: (placement: { x: number; y: number; w: number; h: number }) => void;
  layoutMode: PageLayoutMode;
}) {
  const [tab, setTab] = useState<InspectorTab>("content");
  const { component, props } = block;
  useEffect(() => setTab("content"), [component]);
  const label = component === "accordion"
    ? "Accordion / FAQ"
    : component === "feature-card"
      ? "Kartu fitur"
      : component === "office-locations"
        ? "Jaringan Kantor"
        : "Callout / pengumuman";
  const items = Array.isArray(props.items)
    ? props.items.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
    : [];
  const settingsTitle = `${label} settings`;
  const tabs: readonly (readonly [InspectorTab, string])[] = component === "office-locations"
    ? [["content", "Content"]]
    : [["content", "Content"], ["design", "Design"]];

  const patchItem = (index: number, key: "question" | "answer", value: string) => {
    onPropsChange({
      items: items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item,
      ),
    });
  };

  return (
    <DialogShell
      title={settingsTitle}
      onClose={onClose}
      mode="inspector"
      closable
      block={block}
      layoutMode={layoutMode}
      onPlacementChange={onPlacementChange}
      onPropsChange={onPropsChange}
    >
      {tabs.length > 1 && (
        <InspectorTabs label={settingsTitle} tabs={tabs} value={tab} onChange={setTab} />
      )}

      <div className="page-builder-settings-content page-builder-new-inspector">
        {tab === "content" && component === "accordion" && (
          <div className="page-builder-settings-fields">
            <label>Judul bagian<input value={String(props.title ?? "")} onChange={(event) => onPropsChange({ title: event.target.value })} /></label>
            <label>Perilaku buka
              <SelectControl value={String(props.mode ?? "single")} onChange={(event) => onPropsChange({ mode: event.target.value })}>
                <option value="single">Satu item terbuka</option><option value="multiple">Beberapa item terbuka</option>
              </SelectControl>
            </label>
            {items.map((item, index) => (
              <fieldset className="page-builder-faq-item" key={String(item.id ?? index)}>
                <legend>Pertanyaan {index + 1}</legend>
                <label>Pertanyaan<input value={String(item.question ?? "")} onChange={(event) => patchItem(index, "question", event.target.value)} /></label>
                <label>Jawaban<textarea rows={4} value={String(item.answer ?? "")} onChange={(event) => patchItem(index, "answer", event.target.value)} /></label>
                <button type="button" className="page-builder-delete-button" onClick={() => onPropsChange({ items: items.filter((_, itemIndex) => itemIndex !== index) })}><Trash2 size={14} /> Hapus pertanyaan</button>
              </fieldset>
            ))}
            <button type="button" className="page-builder-add-item" disabled={items.length >= 30} onClick={() => onPropsChange({ items: [...items, { id: crypto.randomUUID(), question: "Pertanyaan baru", answer: "" }] })}><Plus size={15} /> Tambah pertanyaan</button>
          </div>
        )}

        {tab === "content" && component === "feature-card" && (
          <div className="page-builder-settings-fields">
            <label>Judul<input value={String(props.title ?? "")} onChange={(event) => onPropsChange({ title: event.target.value })} /></label>
            <label>Deskripsi<textarea rows={4} value={String(props.description ?? "")} onChange={(event) => onPropsChange({ description: event.target.value })} /></label>
            <label>Badge<input value={String(props.badge ?? "")} onChange={(event) => onPropsChange({ badge: event.target.value })} /></label>
            <label>Label tombol<input value={String(props.ctaLabel ?? "")} onChange={(event) => onPropsChange({ ctaLabel: event.target.value })} /></label>
            <label>URL tombol<input value={String(props.href ?? "")} onChange={(event) => onPropsChange({ href: event.target.value })} placeholder="/produk/tabungan" /></label>
            <button type="button" className="page-builder-media-button" onClick={onOpenMedia}>Pilih gambar dari Pustaka Media</button>
          </div>
        )}

        {tab === "content" && component === "callout" && (
          <div className="page-builder-settings-fields">
            <label>Judul<input value={String(props.title ?? "")} onChange={(event) => onPropsChange({ title: event.target.value })} /></label>
            <label>Pesan<textarea rows={5} value={String(props.message ?? "")} onChange={(event) => onPropsChange({ message: event.target.value })} /></label>
            <label>Label aksi<input value={String(props.actionLabel ?? "")} onChange={(event) => onPropsChange({ actionLabel: event.target.value })} /></label>
            <label>URL aksi<input value={String(props.href ?? "")} onChange={(event) => onPropsChange({ href: event.target.value })} placeholder="/kontak" /></label>
          </div>
        )}

        {tab === "content" && component === "office-locations" && (
          <OfficeLocationsInspector props={props} onPropsChange={onPropsChange} />
        )}

        {tab === "design" && component === "accordion" && (
          <div className="page-builder-settings-fields">
            <label>Tampilan
              <SelectControl value={String(props.style ?? "bordered")} onChange={(event) => onPropsChange({ style: event.target.value })}>
                <option value="bordered">Berbingkai</option><option value="card">Kartu</option>
              </SelectControl>
            </label>
          </div>
        )}
        {tab === "design" && component === "feature-card" && (
          <div className="page-builder-settings-fields">
            <label>Ikon
              <SelectControl value={String(props.icon ?? "shield-check")} onChange={(event) => onPropsChange({ icon: event.target.value })}>
                {FEATURE_ICONS.map((icon) => <option value={icon} key={icon}>{icon}</option>)}
              </SelectControl>
            </label>
            <label>Elevasi kartu
              <SelectControl value={String(props.elevation ?? "subtle")} onChange={(event) => onPropsChange({ elevation: event.target.value })}>
                <option value="none">Tanpa bayangan</option><option value="subtle">Halus</option><option value="raised">Terangkat</option>
              </SelectControl>
            </label>
          </div>
        )}
        {tab === "design" && component === "callout" && (
          <div className="page-builder-settings-fields">
            <label>Varian
              <SelectControl value={String(props.variant ?? "info")} onChange={(event) => onPropsChange({ variant: event.target.value })}>
                <option value="info">Info</option><option value="warning">Peringatan</option><option value="success">Berhasil</option><option value="promo">Promosi / brand</option>
              </SelectControl>
            </label>
            <label>Ikon
              <SelectControl value={String(props.icon ?? "info")} onChange={(event) => onPropsChange({ icon: event.target.value })}>
                {CALLOUT_ICONS.map((icon) => <option value={icon} key={icon}>{icon}</option>)}
              </SelectControl>
            </label>
          </div>
        )}

      </div>

      <footer className="page-builder-dialog-footer">
        <button type="button" className="page-builder-delete-button" onClick={onDelete}><Trash2 size={14} /> Hapus blok</button>
      </footer>
    </DialogShell>
  );
}

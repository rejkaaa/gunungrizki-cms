import { useEffect, useState } from "react";
import { MapPin, Plus, Trash2 } from "lucide-react";
import { getBlockPlacement, type PageBlockProps, type PageBuilderBlock, type PageLayoutMode } from "@/features/pages/page-layout";
import { DialogShell } from "./DialogShell";

type InspectorTab = "content" | "design" | "layout";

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
  const placement = getBlockPlacement(block, layoutMode);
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
  const offices = Array.isArray(props.locations)
    ? props.locations.filter(
        (office): office is Record<string, unknown> =>
          Boolean(office) && typeof office === "object" && !Array.isArray(office),
      )
    : [];
  const tabs: [InspectorTab, string][] = component === "office-locations"
    ? [["content", "Konten"], ["layout", "Posisi"]]
    : [["content", "Konten"], ["design", "Desain"], ["layout", "Posisi"]];

  const patchItem = (index: number, key: "question" | "answer", value: string) => {
    onPropsChange({
      items: items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item,
      ),
    });
  };
  const patchOffice = (
    index: number,
    key: "name" | "address" | "latitude" | "longitude" | "hours" | "whatsapp",
    value: string,
  ) => {
    onPropsChange({
      locations: offices.map((office, officeIndex) =>
        officeIndex === index ? { ...office, [key]: value } : office,
      ),
    });
  };

  return (
    <DialogShell title={label} onClose={onClose} mode="inspector" closable>
      <div className="page-builder-context-tabs" role="tablist" aria-label={`Pengaturan ${label}`}>
        {tabs.map(([value, title]) => (
          <button type="button" role="tab" aria-selected={tab === value} key={value} onClick={() => setTab(value)}>
            {title}
          </button>
        ))}
      </div>

      <div className="page-builder-settings-content page-builder-new-inspector">
        {tab === "content" && component === "accordion" && (
          <div className="page-builder-settings-fields">
            <label>Judul section<input value={String(props.title ?? "")} onChange={(event) => onPropsChange({ title: event.target.value })} /></label>
            <label>Perilaku buka
              <select value={String(props.mode ?? "single")} onChange={(event) => onPropsChange({ mode: event.target.value })}>
                <option value="single">Satu pertanyaan</option><option value="multiple">Beberapa pertanyaan</option>
              </select>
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
            <label>Tautan tombol<input value={String(props.href ?? "")} onChange={(event) => onPropsChange({ href: event.target.value })} placeholder="/produk/tabungan" /></label>
            <button type="button" className="page-builder-media-button" onClick={onOpenMedia}>Pilih gambar dari pustaka media</button>
          </div>
        )}

        {tab === "content" && component === "callout" && (
          <div className="page-builder-settings-fields">
            <label>Judul<input value={String(props.title ?? "")} onChange={(event) => onPropsChange({ title: event.target.value })} /></label>
            <label>Pesan<textarea rows={5} value={String(props.message ?? "")} onChange={(event) => onPropsChange({ message: event.target.value })} /></label>
            <label>Label tindakan<input value={String(props.actionLabel ?? "")} onChange={(event) => onPropsChange({ actionLabel: event.target.value })} /></label>
            <label>Tautan tindakan<input value={String(props.href ?? "")} onChange={(event) => onPropsChange({ href: event.target.value })} placeholder="/kontak" /></label>
          </div>
        )}

        {tab === "content" && component === "office-locations" && (
          <div className="page-builder-settings-fields page-builder-office-fields">
            <label>Judul tampilan
              <input
                value={String(props.title ?? "")}
                maxLength={120}
                onChange={(event) => onPropsChange({ title: event.target.value })}
              />
            </label>
            <label>Deskripsi
              <textarea
                rows={3}
                value={String(props.description ?? "")}
                maxLength={500}
                onChange={(event) => onPropsChange({ description: event.target.value })}
              />
            </label>
            <p className="page-builder-settings-note">
              Di Google Maps, klik kanan tepat pada kantor untuk menyalin koordinat. Isi Latitude dan Longitude agar pin serta petunjuk arah tepat; alamat tetap tampil sebagai informasi kantor. Maksimal 5 kantor.
            </p>
            {offices.map((office, index) => (
              <fieldset className="page-builder-office-item" key={String(office.id ?? index)}>
                <legend>Kantor {index + 1}</legend>
                <label>Nama kantor
                  <input
                    value={String(office.name ?? "")}
                    maxLength={100}
                    onChange={(event) => patchOffice(index, "name", event.target.value)}
                  />
                </label>
                <label>Alamat lengkap
                  <textarea
                    rows={3}
                    value={String(office.address ?? "")}
                    maxLength={600}
                    onChange={(event) => patchOffice(index, "address", event.target.value)}
                  />
                </label>
                <label>Latitude <span>(opsional)</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={-90}
                    max={90}
                    step="any"
                    value={String(office.latitude ?? "")}
                    onChange={(event) => patchOffice(index, "latitude", event.target.value)}
                    placeholder="Contoh: -6.98"
                  />
                </label>
                <label>Longitude <span>(opsional)</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={-180}
                    max={180}
                    step="any"
                    value={String(office.longitude ?? "")}
                    onChange={(event) => patchOffice(index, "longitude", event.target.value)}
                    placeholder="Contoh: 110.42"
                  />
                </label>
                <label>Jam layanan <span>(opsional)</span>
                  <input
                    value={String(office.hours ?? "")}
                    maxLength={160}
                    onChange={(event) => patchOffice(index, "hours", event.target.value)}
                    placeholder="Senin–Jumat, 08.00–15.00"
                  />
                </label>
                <label>WhatsApp <span>(opsional)</span>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={String(office.whatsapp ?? "")}
                    maxLength={30}
                    onChange={(event) => patchOffice(index, "whatsapp", event.target.value)}
                    placeholder="62812..."
                  />
                </label>
                <button
                  type="button"
                  className="page-builder-delete-button"
                  onClick={() => onPropsChange({ locations: offices.filter((_, officeIndex) => officeIndex !== index) })}
                >
                  <Trash2 size={14} /> Hapus kantor
                </button>
              </fieldset>
            ))}
            <button
              type="button"
              className="page-builder-add-item"
              disabled={offices.length >= 5}
              onClick={() => onPropsChange({
                locations: [...offices, {
                  id: crypto.randomUUID(),
                  name: "Kantor baru",
                  address: "",
                  latitude: "",
                  longitude: "",
                  hours: "",
                  whatsapp: "",
                }],
              })}
            >
              <MapPin size={15} /> Tambah kantor
            </button>
          </div>
        )}

        {tab === "design" && component === "accordion" && (
          <div className="page-builder-settings-fields">
            <label>Tampilan
              <select value={String(props.style ?? "bordered")} onChange={(event) => onPropsChange({ style: event.target.value })}>
                <option value="bordered">Bergaris</option><option value="card">Kartu</option>
              </select>
            </label>
          </div>
        )}
        {tab === "design" && component === "feature-card" && (
          <div className="page-builder-settings-fields">
            <label>Ikon
              <select value={String(props.icon ?? "shield-check")} onChange={(event) => onPropsChange({ icon: event.target.value })}>
                {FEATURE_ICONS.map((icon) => <option value={icon} key={icon}>{icon}</option>)}
              </select>
            </label>
            <label>Elevasi kartu
              <select value={String(props.elevation ?? "subtle")} onChange={(event) => onPropsChange({ elevation: event.target.value })}>
                <option value="none">Tanpa bayangan</option><option value="subtle">Halus</option><option value="raised">Tinggi</option>
              </select>
            </label>
          </div>
        )}
        {tab === "design" && component === "callout" && (
          <div className="page-builder-settings-fields">
            <label>Varian
              <select value={String(props.variant ?? "info")} onChange={(event) => onPropsChange({ variant: event.target.value })}>
                <option value="info">Informasi</option><option value="warning">Peringatan</option><option value="success">Berhasil</option><option value="promo">Promosi / brand</option>
              </select>
            </label>
            <label>Ikon
              <select value={String(props.icon ?? "info")} onChange={(event) => onPropsChange({ icon: event.target.value })}>
                {CALLOUT_ICONS.map((icon) => <option value={icon} key={icon}>{icon}</option>)}
              </select>
            </label>
          </div>
        )}

        {tab === "layout" && (
          <div className="page-builder-settings-fields page-builder-position-fields">
            <p className="page-builder-settings-note">Posisi menggunakan grid section. Blok tetap mengikuti batas kanvas dan mode desktop/mobile.</p>
            {([ ["x", "Kolom"], ["y", "Baris"], ["w", "Lebar"], ["h", "Tinggi"] ] as ["x" | "y" | "w" | "h", string][]).map(([key, title]) => (
              <label key={key}>{title}<input type="number" min={key === "w" || key === "h" ? 1 : 0} value={placement[key]} onChange={(event) => onPlacementChange({ x: placement.x, y: placement.y, w: placement.w, h: placement.h, [key]: Number(event.target.value) })} /></label>
            ))}
          </div>
        )}
      </div>

      <footer className="page-builder-dialog-footer">
        <button type="button" className="page-builder-delete-button" onClick={onDelete}><Trash2 size={14} /> Hapus blok</button>
      </footer>
    </DialogShell>
  );
}

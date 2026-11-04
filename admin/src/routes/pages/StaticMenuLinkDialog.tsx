import { useEffect, useMemo, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import {
  useSaveStaticMenuLink,
  type PageSummary,
  type StaticMenuLinkCatalogItem,
  type StaticMenuLinkKey,
  type StaticMenuLinkSummary,
} from "@/features/pages/usePages";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";

type Props = {
  groups: PageSummary[];
  catalog: StaticMenuLinkCatalogItem[];
  assignedKeys: Set<StaticMenuLinkKey>;
  initialGroupId: string;
  initialOrder: number;
  link?: StaticMenuLinkSummary;
  onClose: () => void;
};

export function StaticMenuLinkDialog({
  groups,
  catalog,
  assignedKeys,
  initialGroupId,
  initialOrder,
  link,
  onClose,
}: Props) {
  const saveLink = useSaveStaticMenuLink();
  const availableLinks = useMemo(
    () => catalog.filter((item) => item.key === link?.key || !assignedKeys.has(item.key)),
    [assignedKeys, catalog, link?.key],
  );
  const [groupId, setGroupId] = useState(initialGroupId);
  const [selectedKey, setSelectedKey] = useState<StaticMenuLinkKey>(link?.key ?? availableLinks[0]?.key ?? "ARTIKEL");
  const key = link?.key ?? (
    availableLinks.some((item) => item.key === selectedKey)
      ? selectedKey
      : availableLinks[0]?.key ?? selectedKey
  );
  const selectedLink = catalog.find((item) => item.key === key);
  const [label, setLabel] = useState(link?.customLabel ?? "");
  const [order, setOrder] = useState(link?.order ?? initialOrder);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!groupId || !key) return;
    try {
      await saveLink.mutateAsync({ groupId, key, label, order });
      toast.success(link ? "Link statis diperbarui" : "Link statis ditambahkan ke grup");
      onClose();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <div
      className="page-builder-dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="static-link-dialog-title"
        className="page-builder-dialog max-w-xl"
      >
        <header className="page-builder-dialog-header">
          <h2 id="static-link-dialog-title">{link ? "Ubah link statis" : "Tambah link statis"}</h2>
          <button type="button" aria-label="Tutup" onClick={onClose}>
            <X size={18} />
          </button>
        </header>
        <form onSubmit={(event) => void handleSave(event)}>
          <div className="page-builder-settings-content page-form-metadata-fields">
            <label>
              Link statis
              <select
                value={key}
                disabled={Boolean(link)}
                onChange={(event) => {
                  setSelectedKey(event.target.value as StaticMenuLinkKey);
                  setLabel("");
                }}
              >
                {availableLinks.map((item) => (
                  <option key={item.key} value={item.key}>{item.defaultLabel} · {item.href}</option>
                ))}
              </select>
              {selectedLink && <small>URL tetap: {selectedLink.href}</small>}
            </label>
            <label>
              Grup menu
              <select value={groupId} onChange={(event) => setGroupId(event.target.value)} required>
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>{group.title}</option>
                ))}
              </select>
              {link && <small>Memilih grup lain akan memindahkan link ini langsung.</small>}
            </label>
            <label>
              Label di header
              <input
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                maxLength={100}
                placeholder={selectedLink?.defaultLabel}
              />
              <small>Kosongkan untuk memakai label asli.</small>
            </label>
            <label>
              Urutan dalam grup
              <input
                type="number"
                value={order}
                onChange={(event) => setOrder(Number(event.target.value))}
              />
              <small>Urutan ini dipakai bersama halaman CMS; angka kecil tampil lebih dulu.</small>
            </label>
          </div>
          <footer className="page-builder-dialog-footer flex justify-end gap-2">
            <button type="button" className="page-form-settings-button" onClick={onClose}>Batal</button>
            <button
              type="submit"
              className="page-form-publish"
              disabled={saveLink.isPending || !availableLinks.some((item) => item.key === key)}
            >
              {saveLink.isPending ? "Menyimpan..." : "Simpan link"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

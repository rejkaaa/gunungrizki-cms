import { useEffect, useState, type FormEvent } from "react";
import { ExternalLink, X } from "lucide-react";
import {
  useSaveExternalMenuLink,
  type ExternalMenuLinkSummary,
  type PageSummary,
} from "@/features/pages/usePages";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";

export function ExternalMenuLinkDialog({
  group,
  link,
  initialOrder,
  onClose,
}: {
  group: PageSummary;
  link?: ExternalMenuLinkSummary;
  initialOrder: number;
  onClose: () => void;
}) {
  const saveLink = useSaveExternalMenuLink();
  const [label, setLabel] = useState(link?.label ?? "");
  const [href, setHref] = useState(link?.href ?? "");
  const [order, setOrder] = useState(link?.order ?? initialOrder);
  const isPending = saveLink.isPending;

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPending) onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isPending, onClose]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await saveLink.mutateAsync({
        groupId: group.id,
        id: link?.id,
        label: label.trim(),
        href: href.trim(),
        order,
      });
      toast.success(link ? "Tautan eksternal diperbarui" : "Tautan eksternal ditambahkan");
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
        if (event.target === event.currentTarget && !isPending) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="external-menu-link-title"
        className="page-builder-dialog max-w-xl"
      >
        <header className="page-builder-dialog-header">
          <div>
            <h2 id="external-menu-link-title">
              {link ? "Ubah tautan eksternal" : "Tambah tautan eksternal"}
            </h2>
            <p>Child ini tidak membuat halaman CMS. Tautan akan dibuka di tab baru.</p>
          </div>
          <button type="button" aria-label="Tutup" onClick={onClose} disabled={isPending}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <form onSubmit={(event) => void handleSave(event)}>
          <div className="page-builder-settings-content page-form-metadata-fields">
            <label>
              Judul di navbar
              <input
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                minLength={1}
                maxLength={100}
                placeholder="Contoh: Layanan Online"
                autoFocus
                required
              />
            </label>
            <label>
              URL website
              <input
                type="url"
                value={href}
                onChange={(event) => setHref(event.target.value)}
                maxLength={2048}
                placeholder="https://contoh.com"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
              />
              <small>Gunakan alamat lengkap yang diawali https:// atau http://.</small>
            </label>
            <label>
              Urutan tampil
              <input
                type="number"
                min={1}
                step={1}
                value={order}
                onChange={(event) => setOrder(Number(event.target.value))}
                required
              />
            </label>
          </div>
          <footer className="page-builder-dialog-footer flex justify-between gap-2">
            <span className="page-builder-settings-note">
              <ExternalLink size={14} aria-hidden="true" />
              Di dalam grup {group.title}; mengikuti status grup
            </span>
            <span className="flex gap-2">
              <button
                type="button"
                className="page-form-settings-button"
                onClick={onClose}
                disabled={isPending}
              >
                Batal
              </button>
              <button
                type="submit"
                className="page-form-publish"
                disabled={isPending || label.trim().length === 0 || href.trim().length === 0 || order < 1}
              >
                {isPending ? "Menyimpan..." : link ? "Simpan perubahan" : "Tambah tautan"}
              </button>
            </span>
          </footer>
        </form>
      </section>
    </div>
  );
}

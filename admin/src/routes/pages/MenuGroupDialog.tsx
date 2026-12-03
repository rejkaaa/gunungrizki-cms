import { SelectControl } from "@/components/ui/SelectControl";
import { useEffect, useState } from "react";
import { FolderTree, X } from "lucide-react";
import {
  useCreatePage,
  useUpdatePage,
  type HeaderMenuPosition,
  type PageSummary,
} from "@/features/pages/usePages";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";

const POSITIONS: { value: HeaderMenuPosition; label: string }[] = [
  { value: "BEFORE_PROFILE", label: "Sebelum Profil" },
  { value: "AFTER_PROFILE", label: "Setelah Profil" },
  { value: "AFTER_PRODUCTS", label: "Setelah Produk" },
  { value: "AFTER_ARTICLES", label: "Setelah Artikel" },
  { value: "AFTER_REPORTS", label: "Setelah Laporan" },
];

export function MenuGroupDialog({
  group,
  onClose,
}: {
  group?: PageSummary;
  onClose: () => void;
}) {
  const isEditing = Boolean(group);
  const createPage = useCreatePage();
  const updatePage = useUpdatePage(group?.id ?? "");
  const isPending = createPage.isPending || updatePage.isPending;
  const [title, setTitle] = useState(group?.title ?? "");
  const [headerPosition, setHeaderPosition] = useState<HeaderMenuPosition>(
    group?.headerPosition ?? "AFTER_PROFILE",
  );

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPending) onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [isPending, onClose]);

  async function handleSave(status: "DRAFT" | "PUBLISHED") {
    if (title.trim().length < 3) return;
    try {
      const payload = {
        title: title.trim(),
        isMenuGroup: true,
        headerPosition,
        status,
      };
      if (group) await updatePage.mutateAsync(payload);
      else await createPage.mutateAsync(payload);

      toast.success(
        status === "DRAFT"
          ? "Draf grup menu disimpan"
          : group?.status === "PUBLISHED"
            ? "Perubahan grup menu disimpan"
            : "Grup menu diterbitkan",
      );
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
        aria-labelledby="menu-group-dialog-title"
        className="page-builder-dialog max-w-xl"
      >
        <header className="page-builder-dialog-header">
          <div>
            <h2 id="menu-group-dialog-title">{isEditing ? "Ubah grup menu" : "Buat grup menu"}</h2>
            <p>
              {isEditing
                ? "Ubah nama atau posisi grup menu di navbar."
                : "Grup mengelompokkan tautan di navbar dan tidak memiliki halaman tujuan."}
            </p>
          </div>
          <button type="button" aria-label="Tutup" onClick={onClose} disabled={isPending}>
            <X size={18} />
          </button>
        </header>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleSave("PUBLISHED");
          }}
        >
          <div className="page-builder-settings-content page-form-metadata-fields">
            <label>
              Nama grup
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                minLength={3}
                maxLength={200}
                placeholder="Contoh: Layanan Nasabah"
                autoFocus
                required
              />
            </label>
            <label>
              Posisi di navbar
              <SelectControl
                value={headerPosition}
                onChange={(event) => setHeaderPosition(event.target.value as HeaderMenuPosition)}
              >
                {POSITIONS.map((position) => (
                  <option key={position.value} value={position.value}>{position.label}</option>
                ))}
              </SelectControl>
            </label>
          </div>
          <footer className="page-builder-dialog-footer flex justify-between gap-2">
            <span className="page-builder-settings-note">
              <FolderTree size={14} />
              {isEditing
                ? "Atur urutan grup dengan menyeretnya di daftar Halaman."
                : "Grup baru otomatis ditempatkan di urutan akhir."}
            </span>
            <span className="flex gap-2">
              <button
                type="button"
                className="page-form-settings-button"
                onClick={() => void handleSave("DRAFT")}
                disabled={isPending || title.trim().length < 3}
              >
                Simpan draf
              </button>
              <button type="submit" className="page-form-publish" disabled={isPending || title.trim().length < 3}>
                {isPending
                  ? "Menyimpan..."
                  : isEditing && group?.status === "PUBLISHED"
                    ? "Simpan perubahan"
                    : "Terbitkan"}
              </button>
            </span>
          </footer>
        </form>
      </section>
    </div>
  );
}

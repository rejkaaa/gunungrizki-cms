import { useEffect, useState } from "react";
import { FolderTree, GripVertical, X } from "lucide-react";
import { SelectControl } from "@/components/ui/SelectControl";
import {
  useCreatePage,
  useUpdatePage,
  type HeaderMenuPosition,
  type PageSummary,
} from "@/features/pages/usePages";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";
import styles from "./MenuGroupDialog.module.css";

const POSITIONS: { value: HeaderMenuPosition; label: string }[] = [
  { value: "BEFORE_PROFILE", label: "Before Profile" },
  { value: "AFTER_PROFILE", label: "After Profile" },
  { value: "AFTER_PRODUCTS", label: "After Products" },
  { value: "AFTER_ARTICLES", label: "After Articles" },
  { value: "AFTER_REPORTS", label: "After Reports" },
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
        className={`page-builder-dialog max-w-lg ${styles.dialog}`}
      >
        <header className={`page-builder-dialog-header ${styles.header}`}>
          <div className={styles.headerLead}>
            <span className={styles.headerIcon} aria-hidden="true"><FolderTree size={19} /></span>
            <div className={styles.headerCopy}>
              <h2 id="menu-group-dialog-title">{isEditing ? "Edit menu group" : "Create menu group"}</h2>
              <p>
                {isEditing
                  ? "Perbarui nama grup dan tempat tampilnya di navbar."
                  : "Grup menu mengatur tautan navbar dan tidak memiliki halaman tujuan sendiri."}
              </p>
            </div>
          </div>
          <button
            className={styles.closeButton}
            type="button"
            aria-label="Close"
            onClick={onClose}
            disabled={isPending}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void handleSave("PUBLISHED");
          }}
        >
          <div className={`page-builder-settings-content page-form-metadata-fields ${styles.content}`}>
            <label className={styles.nameField}>
              <span className={styles.fieldLabel}>Group name</span>
              <input
                className={styles.nameInput}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                minLength={3}
                maxLength={200}
                placeholder="e.g. Customer services"
                autoFocus
                required
              />
              <span className={styles.fieldMeta}>
                <small>Shown as the menu group label on the public website.</small>
                <small>{title.length}/200</small>
              </span>
            </label>
            <label className={styles.placementField}>
              <span className={styles.fieldLabel}>Navbar position</span>
              <SelectControl
                className={styles.positionSelect}
                menuZIndex={10030}
                value={headerPosition}
                onChange={(event) => setHeaderPosition(event.target.value as HeaderMenuPosition)}
              >
                {POSITIONS.map((position) => (
                  <option key={position.value} value={position.value}>{position.label}</option>
                ))}
              </SelectControl>
              <small>Choose the navbar section where this group appears.</small>
            </label>
          </div>
          <footer className={`page-builder-dialog-footer ${styles.footer}`}>
            <span className={styles.footerNote}>
              <GripVertical size={15} aria-hidden="true" />
              <span>{isEditing
                ? "Drag this group in Pages to change its order among groups in the same placement."
                : "After saving, drag the group in Pages to change its order."}</span>
            </span>
            <span className={styles.footerActions}>
              <button
                type="button"
                className="page-form-settings-button"
                onClick={onClose}
                disabled={isPending}
              >
                Cancel
              </button>
              <button
                type="button"
                className="page-form-settings-button"
                onClick={() => void handleSave("DRAFT")}
                disabled={isPending || title.trim().length < 3}
              >
                Save draft
              </button>
              <button type="submit" className="page-form-publish" disabled={isPending || title.trim().length < 3}>
                {isPending
                  ? "Saving..."
                  : isEditing && group?.status === "PUBLISHED"
                    ? "Save changes"
                    : "Publish"}
              </button>
            </span>
          </footer>
        </form>
      </section>
    </div>
  );
}

import { useState } from "react";
import { ArrowDown, ArrowUp, Check, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import {
  useCreateDocumentCategory,
  useDeleteDocumentCategory,
  useDocumentCategories,
  useReorderDocumentCategories,
  useUpdateDocumentCategory,
  type DocumentCategory,
} from "@/features/documents/useDocuments";
import { getApiErrorMessage } from "@/lib/api";
import s from "./DocumentCategoryManagementPanel.module.css";

const JUMLAH = new Intl.NumberFormat("id-ID");

function CategoryRow({
  category,
  categories,
  index,
}: {
  category: DocumentCategory;
  categories: DocumentCategory[];
  index: number;
}) {
  const update = useUpdateDocumentCategory();
  const remove = useDeleteDocumentCategory();
  const reorder = useReorderDocumentCategories();
  const confirm = useConfirm();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [description, setDescription] = useState(category.description ?? "");
  const count = category._count?.documents ?? 0;
  const lastCategory = categories.length <= 1;

  function cancelEdit() {
    setName(category.name);
    setDescription(category.description ?? "");
    setEditing(false);
  }

  async function saveEdit() {
    if (!name.trim()) return;
    try {
      await update.mutateAsync({
        id: category.id,
        name: name.trim(),
        description: description.trim(),
      });
      toast.success("Kategori laporan diperbarui");
      setEditing(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function deleteCategory() {
    if (count || lastCategory) return;
    const accepted = await confirm({
      judul: "Delete report category",
      pesan: `Kategori “${category.name}” akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`,
      teksSetuju: "Delete category",
      berbahaya: true,
    });
    if (!accepted) return;
    try {
      const result = await remove.mutateAsync(category.id);
      toast.success(result.message);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function move(delta: -1 | 1) {
    const next = index + delta;
    if (next < 0 || next >= categories.length) return;
    const ids = categories.map((item) => item.id);
    [ids[index], ids[next]] = [ids[next], ids[index]];
    try {
      await reorder.mutateAsync(ids);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <tr>
      <td className={s.categoryCell}>
        {editing ? (
          <input
            className={s.input}
            value={name}
            maxLength={60}
            onChange={(event) => setName(event.target.value)}
            aria-label={`Category name for ${category.name}`}
            autoFocus
          />
        ) : (
          <>
            <strong>{category.name}</strong>
            <span className={s.slug}>{category.slug}</span>
          </>
        )}
      </td>
      <td className={s.descriptionCell}>
        {editing ? (
          <input
            className={s.input}
            value={description}
            maxLength={300}
            onChange={(event) => setDescription(event.target.value)}
            aria-label={`Category description for ${category.name}`}
            placeholder="Deskripsi (hanya untuk admin)"
          />
        ) : (
          category.description || <span className={s.muted}>Tidak ada deskripsi</span>
        )}
      </td>
      <td className={s.countCell}>
        <strong>{JUMLAH.format(count)}</strong>
          <span>related reports</span>
      </td>
      <td className={s.orderCell}>
        <div className={s.orderActions}>
          <button
            type="button"
            className={s.iconButton}
            onClick={() => void move(-1)}
            disabled={index === 0 || reorder.isPending}
            aria-label={`Move ${category.name} up`}
            title="Move up"
          ><ArrowUp size={15} aria-hidden="true" /></button>
          <button
            type="button"
            className={s.iconButton}
            onClick={() => void move(1)}
            disabled={index === categories.length - 1 || reorder.isPending}
            aria-label={`Move ${category.name} down`}
            title="Move down"
          ><ArrowDown size={15} aria-hidden="true" /></button>
        </div>
      </td>
      <td className={s.actionsCell}>
        {editing ? (
          <div className={s.actions}>
            <button
              type="button"
              className={s.iconButton}
              onClick={() => void saveEdit()}
              disabled={update.isPending || !name.trim()}
              aria-label={`Save category ${category.name}`}
              title="Save"
            ><Check size={16} aria-hidden="true" /></button>
            <button type="button" className={s.iconButton} onClick={cancelEdit} aria-label="Cancel changes" title="Cancel">
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className={s.actions}>
            <button
              type="button"
              className={s.iconButton}
              onClick={() => {
                setName(category.name);
                setDescription(category.description ?? "");
                setEditing(true);
              }}
              aria-label={`Edit category ${category.name}`}
              title="Edit category"
            ><Pencil size={15} aria-hidden="true" /></button>
            <button
              type="button"
              className={`${s.iconButton} ${s.deleteButton}`}
              onClick={() => void deleteCategory()}
              disabled={count > 0 || lastCategory || remove.isPending}
              aria-label={count > 0 ? `Move ${count} reports from ${category.name} before deleting it` : lastCategory ? "The last category cannot be deleted" : `Delete category ${category.name}`}
              title={count > 0 ? "Move all related reports first" : lastCategory ? "The last category cannot be deleted" : "Delete category"}
            ><Trash2 size={15} aria-hidden="true" /></button>
          </div>
        )}
      </td>
    </tr>
  );
}

export function DocumentCategoryManagementPanel() {
  const { data: categories, isLoading, isError, error, refetch } = useDocumentCategories();
  const create = useCreateDocumentCategory();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  async function addCategory() {
    if (!name.trim()) return;
    try {
      await create.mutateAsync({ name: name.trim(), description: description.trim() || undefined });
      toast.success(`Kategori “${name.trim()}” ditambahkan`);
      setName("");
      setDescription("");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <section className={s.panel} aria-labelledby="document-categories-heading">
      <header className={s.header}>
        <div>
          <h2 id="document-categories-heading" className={s.title}>Report categories</h2>
          <p className={s.subtitle}>Atur nama dan urutan kategori yang dipakai pada laporan publik.</p>
        </div>
        <span className={s.total}>{categories ? `${categories.length} ${categories.length === 1 ? "category" : "categories"}` : "Categories"}</span>
      </header>

      <form
        className={s.createForm}
        onSubmit={(event) => { event.preventDefault(); void addCategory(); }}
      >
        <label className={s.field}>
          <span>Name</span>
          <input className={s.input} value={name} maxLength={60} onChange={(event) => setName(event.target.value)} placeholder="Contoh: Laporan keberlanjutan" required />
        </label>
        <label className={s.field}>
          <span>Description <span className={s.optional}>(admin only)</span></span>
          <input className={s.input} value={description} maxLength={300} onChange={(event) => setDescription(event.target.value)} placeholder="Catatan internal singkat (opsional)" />
        </label>
        <button className={s.addButton} type="submit" disabled={create.isPending || !name.trim()}>
          <Plus size={16} aria-hidden="true" />
          {create.isPending ? "Saving..." : "Add category"}
        </button>
        <p className={s.formHint}>Slug dibuat otomatis dari nama kategori. Urutan di sini juga mengatur urutan kategori pada filter publik.</p>
      </form>

      {isLoading ? (
        <div className={s.state} role="status">Loading report categories...</div>
      ) : isError ? (
        <div className={s.state} role="alert">
          <p>{getApiErrorMessage(error)}</p>
          <button className={s.retryButton} type="button" onClick={() => void refetch()}><RotateCcw size={14} aria-hidden="true" /> Retry</button>
        </div>
      ) : categories?.length ? (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th scope="col">Category</th><th scope="col">Description</th><th scope="col">Usage</th><th scope="col">Order</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{categories.map((category, index) => <CategoryRow key={category.id} category={category} categories={categories} index={index} />)}</tbody>
          </table>
          <p className={s.tableHint}>Jumlah laporan mencakup semua status, termasuk draf dan item di sampah. Pindahkan atau hapus permanen laporan sebelum menghapus kategorinya.</p>
        </div>
      ) : (
        <div className={s.state}>No report categories yet.</div>
      )}
    </section>
  );
}

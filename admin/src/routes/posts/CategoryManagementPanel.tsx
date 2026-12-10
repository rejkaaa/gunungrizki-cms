import { useState } from "react";
import { Plus, Pencil, Trash2, Check, X, RotateCcw } from "lucide-react";
import {
  useCategories,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
  type Category,
} from "@/features/categories/useCategories";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import s from "./CategoryManagementPanel.module.css";

function CategoryRow({ category }: { category: Category }) {
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();
  const confirm = useConfirm();

  const [edit, setEdit] = useState(false);
  const [nama, setNama] = useState(category.name);
  const [deskripsi, setDeskripsi] = useState(category.description ?? "");

  async function simpan() {
    try {
      await updateCategory.mutateAsync({
        id: category.id,
        name: nama.trim(),
        description: deskripsi.trim() || undefined,
      });

      setEdit(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  function batal() {
    setNama(category.name);
    setDeskripsi(category.description ?? "");
    setEdit(false);
  }

  async function hapus() {
    const jumlah = category._count?.posts ?? 0;

    const setuju = await confirm({
      judul: "Delete category",
      pesan:
        jumlah > 0
          ? `"${category.name}" akan dihapus. ${jumlah} artikel akan kehilangan kategorinya, tapi artikelnya tetap ada.`
          : `"${category.name}" akan dihapus permanen.`,
      teksSetuju: "Delete",
      berbahaya: true,
    });

    if (!setuju) return;

    try {
      const res = await deleteCategory.mutateAsync(category.id);
      toast.success(res.data.message);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  if (edit) {
    return (
      <tr>
        <td>
          <input
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            autoFocus
            aria-label={`Category name for ${category.name}`}
            className={s.input}
          />
        </td>
        <td>
          <input
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            aria-label={`Category description for ${category.name}`}
            className={s.input}
          />
        </td>
        <td className={s.countCell}>
          {category._count?.posts ?? 0}
        </td>
        <td className={s.actions}>
          <div>
            <button
              onClick={simpan}
              disabled={updateCategory.isPending || !nama.trim()}
              className={s.iconButton}
              title="Save"
              aria-label={`Save changes to ${category.name}`}
            >
              <Check size={16} />
            </button>
            <button
              onClick={batal}
              className={s.iconButton}
              title="Cancel"
              aria-label={`Cancel changes to ${category.name}`}
            >
              <X size={16} />
            </button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <tr>
      <td>
        <span className={s.name}>{category.name}</span>
        <span className={s.slug}>/{category.slug}</span>
      </td>

      <td>
        {category.description || <span aria-label="No description">&mdash;</span>}
      </td>

      <td className={s.countCell}>
        {category._count?.posts ?? 0}
      </td>

      <td className={s.actions}>
        <div>
          <button
            onClick={() => setEdit(true)}
            className={s.iconButton}
            title="Edit"
            aria-label={`Edit category ${category.name}`}
          >
            <Pencil size={16} />
          </button>
          <button
            onClick={hapus}
            className={`${s.iconButton} ${s.deleteButton}`}
            title="Delete"
            aria-label={`Delete category ${category.name}`}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </td>
    </tr>
  );
}

export function CategoryManagementPanel() {
  const { data: categories, isLoading, isError, error, refetch } = useCategories();
  const createCategory = useCreateCategory();

  const [nama, setNama] = useState("");
  const [deskripsi, setDeskripsi] = useState("");

  async function tambah() {
    if (!nama.trim()) return;

    try {
      await createCategory.mutateAsync({
        name: nama.trim(),
        description: deskripsi.trim() || undefined,
        order: categories?.length ?? 0,
      });

      toast.success(`Kategori "${nama.trim()}" ditambahkan`);
      setNama("");
      setDeskripsi("");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }


  return (
    <div className={s.panel}>
      <header className={s.header}>
        <div>
          <h2 className={s.title}>Categories</h2>
          <p className={s.description}>
            Kelompokkan artikel dan lihat berapa banyak artikel di setiap kategori.
          </p>
        </div>
        <span className={s.total}>
          {categories ? `${categories.length} ${categories.length === 1 ? "category" : "categories"}` : "Categories"}
        </span>
      </header>

      <form
        className={s.form}
        onSubmit={(event) => {
          event.preventDefault();
          void tambah();
        }}
      >
        <label className={s.field}>
          Name
          <input
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="Category name"
            className={s.input}
          />
        </label>

        <label className={s.field}>
          Description <span className="sr-only">(optional)</span>
          <input
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            placeholder="Short description (optional)"
            className={s.input}
          />
        </label>

        <button
          type="submit"
          disabled={createCategory.isPending || !nama.trim()}
          className={s.addButton}
        >
          <Plus size={16} aria-hidden="true" />
          {createCategory.isPending ? "Saving..." : "Add category"}
        </button>
      </form>

      {isLoading && (
        <p className={s.loading} role="status">Loading categories...</p>
      )}

      {isError && (
        <div className={s.error} role="alert">
          <span>{getApiErrorMessage(error)}</span>
          <button className={s.retryButton} type="button" onClick={() => void refetch()}>
            <RotateCcw size={14} aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {categories && categories.length === 0 && (
        <p className={s.empty}>
          Belum ada kategori. Tambahkan lewat form di atas.
        </p>
      )}

      {categories && categories.length > 0 && (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Name</th>
                <th>Description</th>
                <th>Articles</th>
                <th className={s.actions}><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <CategoryRow key={category.id} category={category} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

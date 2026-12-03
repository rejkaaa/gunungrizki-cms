import { useState } from "react";
import { Check, ExternalLink, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { FeaturedImageFocalPoint } from "@/components/media/FeaturedImageFocalPoint";
import { FeaturedImagePicker } from "@/components/media/FeaturedImagePicker";
import { getApiErrorMessage } from "@/lib/api";
import { mediaUrl } from "@/features/media/useMedia";
import type { Media } from "@/features/posts/usePosts";
import {
  useCreateProductCategory,
  useDeleteProductCategory,
  useProductCategories,
  useUpdateProductCategory,
  type ProductCategory,
} from "@/features/products/useProductCategories";
import s from "./ProductCategoryManagementPanel.module.css";

function CategoryImageField({
  value,
  onChange,
  focalX,
  focalY,
  onFocalChange,
}: {
  value: Media | null;
  onChange: (media: Media | null) => void;
  focalX: number;
  focalY: number;
  onFocalChange: (x: number, y: number) => void;
}) {
  return (
    <div className={s.imageEditor}>
      <div className={s.imagePicker}>
        <FeaturedImagePicker value={value} onChange={onChange} />
      </div>
      {value ? (
        <FeaturedImageFocalPoint
          media={value}
          focalX={focalX}
          focalY={focalY}
          onChange={onFocalChange}
          mode="category"
        />
      ) : (
        <p className={s.fallbackNote}>Tanpa gambar, homepage memakai ilustrasi kontur.</p>
      )}
    </div>
  );
}

function ProductCategoryRow({ category }: { category: ProductCategory }) {
  const updateCategory = useUpdateProductCategory();
  const deleteCategory = useDeleteProductCategory();
  const confirm = useConfirm();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [description, setDescription] = useState(category.description ?? "");
  const [image, setImage] = useState<Media | null>(category.image ?? null);
  const [imageFocalX, setImageFocalX] = useState(category.imageFocalX ?? 50);
  const [imageFocalY, setImageFocalY] = useState(category.imageFocalY ?? 50);
  const productsCount = category._count?.products ?? 0;

  function cancelEdit() {
    setName(category.name);
    setDescription(category.description ?? "");
    setImage(category.image ?? null);
    setImageFocalX(category.imageFocalX ?? 50);
    setImageFocalY(category.imageFocalY ?? 50);
    setEditing(false);
  }

  function changeImage(next: Media | null) {
    if (next?.id !== image?.id) {
      setImageFocalX(50);
      setImageFocalY(50);
    }
    setImage(next);
  }

  async function saveEdit() {
    if (!name.trim()) return;
    try {
      await updateCategory.mutateAsync({
        id: category.id,
        name: name.trim(),
        description: description.trim(),
        imageId: image?.id ?? null,
        imageFocalX,
        imageFocalY,
      });
      toast.success("Kategori produk diperbarui");
      setEditing(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function removeCategory() {
    if (productsCount > 0) return;
    const confirmed = await confirm({
      judul: "Hapus kategori produk",
      pesan: `Kategori “${category.name}” akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`,
      teksSetuju: "Hapus kategori",
      berbahaya: true,
    });
    if (!confirmed) return;

    try {
      const response = await deleteCategory.mutateAsync(category.id);
      toast.success(response.message);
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
            aria-label={`Nama kategori ${category.name}`}
            autoFocus
          />
        ) : (
          <>
            <strong>{category.name}</strong>
            <span className={s.path}>/produk/{category.slug}</span>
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
            aria-label={`Deskripsi kategori ${category.name}`}
            placeholder="Deskripsi singkat (opsional)"
          />
        ) : (
          category.description || <span className={s.muted}>Belum ada deskripsi</span>
        )}
      </td>
      <td className={s.imageCell}>
        {editing ? (
          <CategoryImageField
            value={image}
            onChange={changeImage}
            focalX={imageFocalX}
            focalY={imageFocalY}
            onFocalChange={(x, y) => {
              setImageFocalX(x);
              setImageFocalY(y);
            }}
          />
        ) : category.image ? (
          <div className={s.imageSummary}>
            <img src={mediaUrl(category.image, "thumb")} alt="" />
            <span>{category.image.title || category.image.filename}</span>
          </div>
        ) : (
          <span className={s.defaultImage}>Ilustrasi kontur</span>
        )}
      </td>
      <td className={s.countCell}>
        <span className={s.productCount}>{productsCount}</span>
        <span className={s.countLabel}>produk terkait</span>
      </td>
      <td className={s.actionsCell}>
        {editing ? (
          <div className={s.actions}>
            <button
              type="button"
              className={s.actionButton}
              onClick={() => void saveEdit()}
              disabled={updateCategory.isPending || !name.trim()}
              aria-label={`Simpan kategori ${category.name}`}
              title="Simpan perubahan"
            >
              <Check size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={s.actionButton}
              onClick={cancelEdit}
              aria-label="Batalkan perubahan"
              title="Batal"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className={s.actions}>
            <button
              type="button"
              className={s.actionButton}
              onClick={() => setEditing(true)}
              aria-label={`Ubah kategori ${category.name}`}
              title="Ubah kategori"
            >
              <Pencil size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={`${s.actionButton} ${s.deleteButton}`}
              onClick={() => void removeCategory()}
              disabled={productsCount > 0 || deleteCategory.isPending}
              aria-label={
                productsCount > 0
                  ? `Pindahkan ${productsCount} produk dari ${category.name} sebelum kategori dapat dihapus`
                  : `Hapus kategori ${category.name}`
              }
              title={
                productsCount > 0
                  ? `Pindahkan ${productsCount} produk terkait sebelum menghapus kategori`
                  : "Hapus kategori"
              }
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </div>
        )}
      </td>
    </tr>
  );
}

export function ProductCategoryManagementPanel() {
  const { data: categories, isLoading, isError, error, refetch } = useProductCategories();
  const createCategory = useCreateProductCategory();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState<Media | null>(null);
  const [imageFocalX, setImageFocalX] = useState(50);
  const [imageFocalY, setImageFocalY] = useState(50);

  function changeNewImage(next: Media | null) {
    if (next?.id !== image?.id) {
      setImageFocalX(50);
      setImageFocalY(50);
    }
    setImage(next);
  }

  async function addCategory() {
    if (!name.trim()) return;
    const order = categories?.reduce((highest, category) => Math.max(highest, category.order), -1) ?? -1;
    try {
      await createCategory.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined,
        order: order + 1,
        imageId: image?.id ?? null,
        imageFocalX,
        imageFocalY,
      });
      toast.success(`Kategori “${name.trim()}” ditambahkan`);
      setName("");
      setDescription("");
      setImage(null);
      setImageFocalX(50);
      setImageFocalY(50);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <section className={s.panel} aria-labelledby="product-categories-heading">
      <header className={s.header}>
        <div>
          <h2 id="product-categories-heading" className={s.title}>Kategori produk</h2>
          <p className={s.subtitle}>
            Kategori menentukan halaman publik dan tempat produk ditampilkan.
          </p>
        </div>
        <span className={s.total}>
          {categories ? `${categories.length} kategori` : "Kategori"}
        </span>
      </header>

      <form
        className={s.createForm}
        onSubmit={(event) => {
          event.preventDefault();
          void addCategory();
        }}
      >
        <label className={s.field}>
          <span>Nama kategori</span>
          <input
            className={s.input}
            value={name}
            maxLength={60}
            onChange={(event) => setName(event.target.value)}
            placeholder="Contoh: Simpanan pendidikan"
            required
          />
        </label>
        <label className={s.field}>
          <span>Deskripsi <span className={s.optional}>(opsional)</span></span>
          <input
            className={s.input}
            value={description}
            maxLength={300}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Ringkasan yang tampil di halaman kategori"
          />
        </label>
        <div className={s.field}>
          <span>Gambar kartu homepage <span className={s.optional}>(opsional)</span></span>
          <CategoryImageField
            value={image}
            onChange={changeNewImage}
            focalX={imageFocalX}
            focalY={imageFocalY}
            onFocalChange={(x, y) => {
              setImageFocalX(x);
              setImageFocalY(y);
            }}
          />
        </div>
        <button className={s.addButton} type="submit" disabled={createCategory.isPending || !name.trim()}>
          <Plus size={16} aria-hidden="true" />
          {createCategory.isPending ? "Menyimpan..." : "Tambah kategori"}
        </button>
        <p className={s.formHint}>
          Alamat dibuat dari nama kategori. Mengubah nama nanti juga mengubah alamat halamannya.
        </p>
      </form>

      {isLoading ? (
        <div className={s.loading} role="status">Memuat kategori produk...</div>
      ) : isError ? (
        <div className={s.state} role="alert">
          <p>{getApiErrorMessage(error)}</p>
          <button className={s.retryButton} type="button" onClick={() => void refetch()}>
            <RotateCcw size={14} aria-hidden="true" />
            Coba lagi
          </button>
        </div>
      ) : categories?.length ? (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">Kategori</th>
                <th scope="col">Deskripsi</th>
                <th scope="col">Gambar homepage</th>
                <th scope="col">Produk</th>
                <th scope="col"><span className="sr-only">Aksi</span></th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => <ProductCategoryRow key={category.id} category={category} />)}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={s.empty}>
          <span className={s.emptyMark} aria-hidden="true"><ExternalLink size={18} /></span>
          <p>Belum ada kategori. Tambahkan kategori agar produk bisa ditampilkan di website.</p>
        </div>
      )}
    </section>
  );
}

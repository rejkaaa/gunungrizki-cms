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
import { SeoPanel } from "@/components/seo/SeoPanel";
import { slugify } from "@/lib/utils";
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
        <p className={s.fallbackNote}>The homepage uses contour art when no image is selected.</p>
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
  const [metaTitle, setMetaTitle] = useState(category.metaTitle ?? "");
  const [metaDescription, setMetaDescription] = useState(category.metaDescription ?? "");
  const [ogImage, setOgImage] = useState<Media | null>(category.ogImage ?? null);
  const productsCount = category._count?.products ?? 0;

  function cancelEdit() {
    setName(category.name);
    setDescription(category.description ?? "");
    setImage(category.image ?? null);
    setImageFocalX(category.imageFocalX ?? 50);
    setImageFocalY(category.imageFocalY ?? 50);
    setMetaTitle(category.metaTitle ?? "");
    setMetaDescription(category.metaDescription ?? "");
    setOgImage(category.ogImage ?? null);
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
        metaTitle: metaTitle.trim(),
        metaDescription: metaDescription.trim(),
        ogImageId: ogImage?.id ?? null,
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
    <>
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
          category.description || <span className={s.muted}>No description</span>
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
          <span className={s.defaultImage}>Contour art</span>
        )}
      </td>
      <td className={s.countCell}>
        <span className={s.productCount}>{productsCount}</span>
        <span className={s.countLabel}>related products</span>
      </td>
      <td className={s.actionsCell}>
        {editing ? (
          <div className={s.actions}>
            <button
              type="button"
              className={s.actionButton}
              onClick={() => void saveEdit()}
              disabled={updateCategory.isPending || !name.trim()}
              aria-label={`Save category ${category.name}`}
              title="Save changes"
            >
              <Check size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={s.actionButton}
              onClick={cancelEdit}
              aria-label="Discard changes"
              title="Cancel"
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
              aria-label={`Edit category ${category.name}`}
              title="Edit category"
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
                  ? `Move ${productsCount} products out of ${category.name} before deleting this category`
                  : `Delete category ${category.name}`
              }
              title={
                productsCount > 0
                  ? `Move ${productsCount} related products before deleting this category`
                  : "Delete category"
              }
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </div>
        )}
      </td>
    </tr>
    {editing && (
      <tr>
        <td colSpan={5}>
          <div style={{ display: "grid", gap: 10, maxWidth: 640, padding: "4px 0 12px" }}>
            <strong>SEO for “{category.name}”</strong>
            <SeoPanel
              idPrefix={`kategori-${category.id}`}
              stacked
              breadcrumb={`gunungrizki.co.id › produk › ${category.slug}`}
              title={name}
              fallbackDescription={description}
              featuredImage={image}
              metaTitle={metaTitle}
              metaDescription={metaDescription}
              ogImage={ogImage}
              onMetaTitleChange={setMetaTitle}
              onMetaDescriptionChange={setMetaDescription}
              onOgImageChange={setOgImage}
              titlePlaceholder={name || "Mengikuti nama kategori"}
              descriptionPlaceholder={description || "Mengikuti deskripsi kategori"}
            />
          </div>
        </td>
      </tr>
    )}
    </>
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
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [ogImage, setOgImage] = useState<Media | null>(null);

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
        metaTitle: metaTitle.trim() || undefined,
        metaDescription: metaDescription.trim() || undefined,
        ogImageId: ogImage?.id ?? null,
      });
      toast.success(`Kategori “${name.trim()}” ditambahkan`);
      setName("");
      setDescription("");
      setImage(null);
      setImageFocalX(50);
      setImageFocalY(50);
      setMetaTitle("");
      setMetaDescription("");
      setOgImage(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <section className={s.panel} aria-labelledby="product-categories-heading">
      <header className={s.header}>
        <div>
              <h2 id="product-categories-heading" className={s.title}>Product categories</h2>
          <p className={s.subtitle}>
            Kategori menentukan halaman publik dan tempat produk ditampilkan.
          </p>
        </div>
        <span className={s.total}>
          {categories ? `${categories.length} categories` : "Categories"}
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
          <span>Category name</span>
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
          <span>Description <span className={s.optional}>(optional)</span></span>
          <input
            className={s.input}
            value={description}
            maxLength={300}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Ringkasan yang tampil di halaman kategori"
          />
        </label>
        <div className={s.field}>
          <span>Homepage card image <span className={s.optional}>(optional)</span></span>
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
        <details className={s.seoDetails}>
          <summary>Category SEO <span className={s.optional}>(optional)</span></summary>
          <SeoPanel
            idPrefix="kategori-baru"
            stacked
            breadcrumb={`gunungrizki.co.id › produk › ${slugify(name) || "nama-kategori"}`}
            title={name}
            fallbackDescription={description}
            featuredImage={image}
            metaTitle={metaTitle}
            metaDescription={metaDescription}
            ogImage={ogImage}
            onMetaTitleChange={setMetaTitle}
            onMetaDescriptionChange={setMetaDescription}
            onOgImageChange={setOgImage}
            titlePlaceholder={name || "Mengikuti nama kategori"}
            descriptionPlaceholder={description || "Mengikuti deskripsi kategori"}
          />
        </details>
        <button className={s.addButton} type="submit" disabled={createCategory.isPending || !name.trim()}>
          <Plus size={16} aria-hidden="true" />
            {createCategory.isPending ? "Saving..." : "Add category"}
        </button>
        <p className={s.formHint}>
          Alamat dibuat dari nama kategori. Mengubah nama nanti juga mengubah alamat halamannya.
        </p>
      </form>

      {isLoading ? (
        <div className={s.loading} role="status">Loading product categories...</div>
      ) : isError ? (
        <div className={s.state} role="alert">
          <p>{getApiErrorMessage(error)}</p>
          <button className={s.retryButton} type="button" onClick={() => void refetch()}>
            <RotateCcw size={14} aria-hidden="true" />
            Retry
          </button>
        </div>
      ) : categories?.length ? (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th scope="col">Category</th>
                <th scope="col">Description</th>
                <th scope="col">Homepage image</th>
                <th scope="col">Products</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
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
          <p>No categories yet. Add a category to organize products on the website.</p>
        </div>
      )}
    </section>
  );
}

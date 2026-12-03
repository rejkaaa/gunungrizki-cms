import { SelectControl } from "@/components/ui/SelectControl";
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Image as ImageIcon,
  LoaderCircle,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  useDeleteProduct,
  useProducts,
  type Product,
} from "@/features/products/useProducts";
import { useProductCategories } from "@/features/products/useProductCategories";
import { mediaUrl } from "@/features/media/useMedia";
import { getApiErrorMessage } from "@/lib/api";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { ProductCategoryManagementPanel } from "./ProductCategoryManagementPanel";
import s from "./ProductListPage.module.css";

type CategoryFilter = string | "ALL";
type StatusFilter = "ALL" | Product["status"];

function formatTanggal(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function statusLabel(status: Product["status"]) {
  return status === "PUBLISHED" ? "Terbit" : "Draf";
}

function categoryClass(slug: string) {
  if (slug === "tabungan") return s.tabungan;
  if (slug === "deposito") return s.deposito;
  if (slug === "kredit") return s.kredit;
  return s.customCategory;
}

function statusClass(status: Product["status"]) {
  return status === "PUBLISHED" ? s.published : s.draft;
}

export function ProductListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const section = searchParams.get("tab") === "kategori" ? "CATEGORIES" : "PRODUCTS";
  const { data: products, isLoading, isError, error, refetch } = useProducts();
  const { data: categories, isError: categoriesError, error: categoriesLoadError } = useProductCategories();
  const deleteProduct = useDeleteProduct();
  const confirm = useConfirm();
  const [category, setCategory] = useState<CategoryFilter>("ALL");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const categoryItem of categories ?? []) counts.set(categoryItem.id, 0);
    for (const product of products ?? []) {
      counts.set(product.categoryId, (counts.get(product.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [categories, products]);

  const filterCategories = useMemo(() => {
    if (categories?.length) return categories;
    const seen = new Set<string>();
    return (products ?? [])
      .map((product) => product.category)
      .filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      })
      .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, "id"));
  }, [categories, products]);

  const filteredProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("id-ID");
    const categoryOrder = new Map(filterCategories.map((item, index) => [item.id, index]));

    return (products ?? [])
      .filter((product) => category === "ALL" || product.categoryId === category)
      .filter((product) => status === "ALL" || product.status === status)
      .filter((product) => {
        if (!normalizedSearch) return true;
        return [product.name, product.summary, product.slug].some(
          (value) =>
            value?.toLocaleLowerCase("id-ID").includes(normalizedSearch) ?? false,
        );
      })
      .sort(
        (a, b) =>
          (categoryOrder.get(a.categoryId) ?? Number.MAX_SAFE_INTEGER) -
            (categoryOrder.get(b.categoryId) ?? Number.MAX_SAFE_INTEGER) ||
          a.order - b.order ||
          a.name.localeCompare(b.name, "id"),
      );
  }, [products, filterCategories, category, status, search]);

  const hasFilters = category !== "ALL" || status !== "ALL" || search.trim() !== "";

  async function handleDelete(product: Product) {
    const setuju = await confirm({
      judul: "Hapus produk",
      pesan: `“${product.name}” akan dihapus permanen dari daftar produk.`,
      teksSetuju: "Hapus produk",
      berbahaya: true,
    });

    if (!setuju) return;

    try {
      await deleteProduct.mutateAsync(product.id);
      toast.success("Produk dihapus");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  function resetFilters() {
    setCategory("ALL");
    setStatus("ALL");
    setSearch("");
  }

  function switchSection(next: "PRODUCTS" | "CATEGORIES") {
    const nextParams = new URLSearchParams(searchParams);
    if (next === "CATEGORIES") nextParams.set("tab", "kategori");
    else nextParams.delete("tab");
    setSearchParams(nextParams);
  }

  return (
    <main className={s.page} data-ui="product-list">
      <section className={s.sheet} aria-labelledby="product-list-title">
        <header className={s.header}>
          <div className={s.headingCopy}>
            <span className={s.headingMark} aria-hidden="true">
              <Package size={18} />
            </span>
            <div>
              <h1 id="product-list-title" className={s.title}>
                Produk
              </h1>
              <p className={s.subtitle}>
                {section === "PRODUCTS"
                  ? "Kelola informasi, status, kategori, dan urutan produk yang tampil di website."
                  : "Atur kategori untuk mengelompokkan produk dan membuat halaman publiknya."}
              </p>
            </div>
          </div>
          {section === "PRODUCTS" && (
            <Link to="/produk/baru" className={s.primary}>
              <Plus size={17} aria-hidden="true" />
              Tambah produk
            </Link>
          )}
        </header>

        <nav className={s.sectionTabs} aria-label="Bagian produk">
          <button
            type="button"
            aria-pressed={section === "PRODUCTS"}
            className={s.sectionTab}
            onClick={() => switchSection("PRODUCTS")}
          >
            Produk <span>{products?.length ?? 0}</span>
          </button>
          <button
            type="button"
            aria-pressed={section === "CATEGORIES"}
            className={s.sectionTab}
            onClick={() => switchSection("CATEGORIES")}
          >
            Kategori <span>{categories?.length ?? 0}</span>
          </button>
        </nav>

        {section === "CATEGORIES" ? (
          <ProductCategoryManagementPanel />
        ) : (
          <>
            {categoriesError && (
              <p className={s.inlineError} role="alert">
                Kategori lengkap belum dapat dimuat. Filter tetap menampilkan kategori dari produk yang tersedia. {getApiErrorMessage(categoriesLoadError)}
              </p>
            )}
            <nav className={s.categoryTabs} aria-label="Filter kategori produk">
            <button
                type="button"
                aria-pressed={category === "ALL"}
                className={s.categoryTab}
                onClick={() => setCategory("ALL")}
              >
                <span>Semua</span>
                <span className={s.count}>{products?.length ?? 0}</span>
              </button>
              {filterCategories.map((categoryItem) => (
                <button
                  key={categoryItem.id}
                  type="button"
                  aria-pressed={category === categoryItem.id}
                  className={s.categoryTab}
                  onClick={() => setCategory(categoryItem.id)}
                >
                  <span>{categoryItem.name}</span>
                  <span className={s.count}>{categoryCounts.get(categoryItem.id) ?? 0}</span>
                </button>
              ))}
            </nav>

        <div className={s.toolbar}>
          <div className={s.search}>
            <Search size={16} aria-hidden="true" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari nama atau ringkasan produk"
              aria-label="Cari produk"
            />
            {search && (
              <button
                className={s.clearSearch}
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setSearch("")}
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className={s.toolbarEnd}>
            <label className={s.statusFilter}>
              <span>Status</span>
              <SelectControl
                value={status}
                onChange={(event) => setStatus(event.target.value as StatusFilter)}
                aria-label="Filter status produk"
              >
                <option value="ALL">Semua</option>
                <option value="PUBLISHED">Terbit</option>
                <option value="DRAFT">Draf</option>
              </SelectControl>
            </label>
            <span className={s.resultCount} aria-live="polite">
              {filteredProducts.length} dari {products?.length ?? 0} produk
            </span>
          </div>
        </div>

        {isLoading ? (
          <div className={s.skeleton} role="status" aria-label="Memuat produk">
            {Array.from({ length: 5 }, (_, index) => (
              <div className={s.skeletonRow} key={index} />
            ))}
            <span className="sr-only">Memuat produk</span>
          </div>
        ) : isError ? (
          <div className={s.state} role="alert">
            <span className={s.stateIcon} aria-hidden="true">
              <RotateCcw size={19} />
            </span>
            <h2>Produk belum dapat dimuat</h2>
            <p>{getApiErrorMessage(error)}</p>
            <button className={s.secondary} type="button" onClick={() => void refetch()}>
              <RotateCcw size={15} aria-hidden="true" />
              Coba lagi
            </button>
          </div>
        ) : products?.length === 0 ? (
          <div className={s.state}>
            <span className={s.stateIcon} aria-hidden="true">
              <Package size={20} />
            </span>
            <h2>Belum ada produk</h2>
            <p>Tambahkan produk pertama agar informasi layanan dapat dikelola di sini.</p>
            <Link to="/produk/baru" className={s.secondaryLink}>
              <Plus size={15} aria-hidden="true" />
              Tambah produk pertama
            </Link>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className={s.state}>
            <span className={s.stateIcon} aria-hidden="true">
              <Search size={19} />
            </span>
            <h2>Produk tidak ditemukan</h2>
            <p>Coba kata pencarian atau filter yang berbeda.</p>
            {hasFilters && (
              <button className={s.secondary} type="button" onClick={resetFilters}>
                Hapus semua filter
              </button>
            )}
          </div>
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th scope="col">Produk</th>
                  <th scope="col">Kategori</th>
                  <th scope="col">Status</th>
                  <th scope="col">Urutan</th>
                  <th scope="col">Terakhir diubah</th>
                  <th scope="col">
                    <span className="sr-only">Aksi</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => (
                  <tr className={s.row} key={product.id}>
                    <td className={s.productCell}>
                      <div className={s.productIdentity}>
                        <div className={s.thumbnail}>
                          {product.featuredImage ? (
                            <img
                              src={mediaUrl(product.featuredImage, "thumb")}
                              alt={product.featuredImage.alt || ""}
                              loading="lazy"
                            />
                          ) : (
                            <span role="img" aria-label="Belum ada gambar produk">
                              <ImageIcon size={17} aria-hidden="true" />
                            </span>
                          )}
                        </div>
                        <div className={s.productCopy}>
                          <Link className={s.productName} to={`/produk/${product.id}`}>
                            {product.name}
                          </Link>
                          <p className={s.productSummary}>
                            {product.summary || `/${product.slug}`}
                          </p>
                          <div className={s.mobileMeta}>
                            <span className={`${s.category} ${categoryClass(product.category.slug)}`}>
                              {product.category.name}
                            </span>
                            <span className={`${s.status} ${statusClass(product.status)}`}>
                              <span className={s.statusDot} aria-hidden="true" />
                              {statusLabel(product.status)}
                            </span>
                            <span>Urutan {product.order}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`${s.category} ${categoryClass(product.category.slug)}`}>
                        {product.category.name}
                      </span>
                    </td>
                    <td>
                      <span className={`${s.status} ${statusClass(product.status)}`}>
                        <span className={s.statusDot} aria-hidden="true" />
                        {statusLabel(product.status)}
                      </span>
                    </td>
                    <td className={s.orderCell}>{String(product.order).padStart(2, "0")}</td>
                    <td className={s.dateCell}>{formatTanggal(product.updatedAt)}</td>
                    <td className={s.actionsCell}>
                      <Link
                        className={s.iconButton}
                        to={`/produk/${product.id}`}
                        aria-label={`Ubah ${product.name}`}
                        title="Ubah produk"
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </Link>
                      <button
                        className={`${s.iconButton} ${s.deleteButton}`}
                        type="button"
                        disabled={deleteProduct.isPending}
                        onClick={() => void handleDelete(product)}
                        aria-label={`Hapus ${product.name}`}
                        title="Hapus produk"
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {deleteProduct.isPending && (
          <span className="sr-only" role="status">
            <LoaderCircle className="animate-spin" aria-hidden="true" />
            Menghapus produk
          </span>
        )}
          </>
        )}
      </section>
    </main>
  );
}

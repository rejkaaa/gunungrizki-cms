import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { FeaturedImagePicker } from "@/components/media/FeaturedImagePicker";
import {
  useProduct,
  useCreateProduct,
  useUpdateProduct,
  LABEL_TIPE,
  type ProductType,
} from "@/features/products/useProducts";
import type { Media } from "@/features/posts/usePosts";
import { getApiErrorMessage } from "@/lib/api";

export function ProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const { data: product, isLoading } = useProduct(id);
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct(id ?? "");

  const [type, setType] = useState<ProductType>("TABUNGAN");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [order, setOrder] = useState(0);
  const [featuredImage, setFeaturedImage] = useState<Media | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!product) return;

    setType(product.type);
    setName(product.name);
    setSlug(product.slug);
    setSummary(product.summary ?? "");
    setContent(product.content);
    setOrder(product.order);
    setFeaturedImage(product.featuredImage);
  }, [product]);

  async function save(status: "DRAFT" | "PUBLISHED") {
    setError("");

    const payload = {
      type,
      name,
      content,
      summary: summary || undefined,
      slug: slug || undefined,
      status,
      order,
      featuredImageId: featuredImage?.id ?? null,
    };

    try {
      if (isEdit) {
        await updateProduct.mutateAsync(payload);
      } else {
        await createProduct.mutateAsync(payload);
      }

      navigate("/produk");
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  }

  const saving = createProduct.isPending || updateProduct.isPending;

  if (isEdit && isLoading) {
    return <p className="p-8 text-sm text-slate-500">Memuat produk...</p>;
  }

  return (
    <div className="p-8">
      <button
        onClick={() => navigate("/produk")}
        className="mb-4 flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700"
      >
        <ArrowLeft size={16} />
        Kembali ke daftar
      </button>

      <h1 className="mb-6 text-xl font-semibold text-slate-800">
        {isEdit ? "Ubah produk" : "Tambah produk"}
      </h1>

      {error && (
        <p className="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Nama produk
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Tabungan Rizki Sejahtera"
              className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-brand-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Alamat halaman
            </label>
            <div className="flex items-center rounded-md border border-slate-300 focus-within:border-brand-500">
              <span className="pl-3 text-sm text-slate-400">/produk/</span>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="dibuat otomatis dari nama"
                className="flex-1 bg-transparent px-1 py-2 text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Ringkasan
            </label>
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={2}
              maxLength={300}
              placeholder="Satu kalimat yang tampil di daftar produk"
              className="w-full resize-none rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
            <p className="mt-1 text-xs text-slate-500">
              {summary.length}/300 karakter
            </p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Deskripsi lengkap
            </label>
            <RichTextEditor value={content} onChange={setContent} />
          </div>
        </div>

        <aside className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Jenis produk
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as ProductType)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
            >
              {Object.entries(LABEL_TIPE).map(([nilai, label]) => (
                <option key={nilai} value={nilai}>
                  {label}
                </option>
              ))}
            </select>

            <label className="mb-1 mt-4 block text-sm font-medium text-slate-700">
              Urutan tampil
            </label>
            <input
              type="number"
              value={order}
              onChange={(e) => setOrder(Number(e.target.value))}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
            <p className="mt-1 text-xs text-slate-500">
              Angka kecil tampil lebih dulu, dalam kelompok jenisnya.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="mb-3 text-sm font-medium text-slate-700">
              Gambar produk
            </p>
            <FeaturedImagePicker
              value={featuredImage}
              onChange={setFeaturedImage}
            />
          </div>

          <div className="space-y-2">
            <button
              onClick={() => save("DRAFT")}
              disabled={saving || !name}
              className="w-full rounded-md border border-slate-300 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Simpan sebagai draf
            </button>
            <button
              onClick={() => save("PUBLISHED")}
              disabled={saving || !name}
              className="w-full rounded-md bg-brand-600 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "Terbitkan"}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { FeaturedImagePicker } from "@/components/media/FeaturedImagePicker";
import {
  usePage,
  usePages,
  useCreatePage,
  useUpdatePage,
} from "@/features/pages/usePages";
import type { Media } from "@/features/posts/usePosts";
import { getApiErrorMessage } from "@/lib/api";

export function PageFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const { data: page, isLoading } = usePage(id);
  const { data: semuaHalaman } = usePages();
  const createPage = useCreatePage();
  const updatePage = useUpdatePage(id ?? "");

  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [content, setContent] = useState("");
  const [parentId, setParentId] = useState("");
  const [order, setOrder] = useState(0);
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [featuredImage, setFeaturedImage] = useState<Media | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!page) return;

    setTitle(page.title);
    setSlug(page.slug);
    setContent(page.content);
    setParentId(page.parentId ?? "");
    setOrder(page.order);
    setMetaTitle(page.metaTitle ?? "");
    setMetaDescription(page.metaDescription ?? "");
    setFeaturedImage(page.featuredImage);
  }, [page]);

  // Hanya halaman tingkat atas yang boleh jadi induk, dan bukan dirinya sendiri
  const kandidatInduk = semuaHalaman?.filter((p) => p.id !== id) ?? [];

  const punyaAnak = Boolean(
    semuaHalaman?.find((p) => p.id === id)?.children?.length,
  );

  async function save(status: "DRAFT" | "PUBLISHED") {
    setError("");

    const payload = {
      title,
      content,
      slug: slug || undefined,
      status,
      order,
      parentId: parentId || null,
      featuredImageId: featuredImage?.id ?? null,
      metaTitle: metaTitle || undefined,
      metaDescription: metaDescription || undefined,
    };

    try {
      if (isEdit) {
        await updatePage.mutateAsync(payload);
      } else {
        await createPage.mutateAsync(payload);
      }

      navigate("/halaman");
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  }

  const saving = createPage.isPending || updatePage.isPending;

  if (isEdit && isLoading) {
    return <p className="p-8 text-sm text-slate-500">Memuat halaman...</p>;
  }

  return (
    <div className="p-8">
      <button
        onClick={() => navigate("/halaman")}
        className="mb-4 flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700"
      >
        <ArrowLeft size={16} />
        Kembali ke daftar
      </button>

      <h1 className="mb-6 text-xl font-semibold text-slate-800">
        {isEdit ? "Ubah halaman" : "Buat halaman"}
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
              Judul
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Visi dan Misi"
              className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-brand-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Alamat halaman
            </label>
            <div className="flex items-center gap-1 text-sm">
              <span className="text-slate-400">/</span>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="dibuat otomatis dari judul"
                className="flex-1 rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-brand-500"
              />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Mengubah ini akan mengubah alamat halaman di website.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Isi halaman
            </label>
            <RichTextEditor value={content} onChange={setContent} />
          </div>
        </div>

        <aside className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Induk halaman
            </label>

            {punyaAnak ? (
              <p className="text-xs text-slate-500">
                Halaman ini punya sub-halaman, jadi harus tetap di tingkat atas.
              </p>
            ) : (
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
              >
                <option value="">Halaman tingkat atas</option>
                {kandidatInduk.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}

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
              Angka kecil tampil lebih dulu.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="mb-3 text-sm font-medium text-slate-700">
              Gambar utama
            </p>
            <FeaturedImagePicker
              value={featuredImage}
              onChange={setFeaturedImage}
            />
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="mb-3 text-sm font-medium text-slate-700">
              Tampilan di Google
            </p>

            <label className="mb-1 block text-xs text-slate-600">
              Judul ({metaTitle.length}/70)
            </label>
            <input
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              maxLength={70}
              placeholder={title || "Kosongkan untuk pakai judul halaman"}
              className="mb-3 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
            />

            <label className="mb-1 block text-xs text-slate-600">
              Deskripsi ({metaDescription.length}/160)
            </label>
            <textarea
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              maxLength={160}
              rows={3}
              className="w-full resize-none rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
          </div>

          <div className="space-y-2">
            <button
              onClick={() => save("DRAFT")}
              disabled={saving || !title}
              className="w-full rounded-md border border-slate-300 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Simpan sebagai draf
            </button>
            <button
              onClick={() => save("PUBLISHED")}
              disabled={saving || !title}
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

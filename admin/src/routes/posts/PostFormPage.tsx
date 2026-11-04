import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { RichTextEditor } from "@/components/editor/RichTextEditor";
import { FeaturedImagePicker } from "@/components/media/FeaturedImagePicker";
import {
  usePost,
  useCreatePost,
  useUpdatePost,
  type Media,
} from "@/features/posts/usePosts";
import { getApiErrorMessage } from "@/lib/api";
import { RevisionPanel } from "@/components/revisions/RevisionPanel";
import { useQueryClient } from "@tanstack/react-query";
import { useCategories } from "@/features/categories/useCategories";
import { toast } from "sonner";
import {
  useAutosave,
  ambilDraft,
  hapusDraft,
  useBeforeUnload,
} from "@/hooks/useAutosave";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { slugify } from "@/lib/utils";
import { GalleryPicker } from "@/components/media/GalleryPicker";
import { api } from "@/lib/api";

export function PostFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const { data: post, isLoading } = usePost(id);
  const createPost = useCreatePost();
  const updatePost = useUpdatePost(id ?? "");

  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [featuredImage, setFeaturedImage] = useState<Media | null>(null);
  const [ogImage, setOgImage] = useState<Media | null>(null);
  const [gallery, setGallery] = useState<Media[]>([]);
  const confirm = useConfirm();

  const queryClient = useQueryClient();

  const { data: categories } = useCategories();
  const [categoryId, setCategoryId] = useState("");

  const [slug, setSlug] = useState("");
  const [slugDisentuh, setSlugDisentuh] = useState(false);

  const kunciDraft = id ?? "artikel-baru";
  const sudahDisimpan = useRef(false);

  const [adaPerubahan, setAdaPerubahan] = useState(false);
  const [tawaranDraft, setTawaranDraft] = useState<{
    waktu: number;
    data: any;
  } | null>(null);

  const isiForm = {
    title,
    excerpt,
    metaTitle,
    metaDescription,
    content,
    status,
    categoryId,
    ogImageId: ogImage?.id ?? null,
  };

  const { terakhirSimpan } = useAutosave(
    kunciDraft,
    isiForm,
    adaPerubahan && !sudahDisimpan.current,
  );

  useBeforeUnload(adaPerubahan);

  // Tandai ada perubahan setiap field disentuh
  useEffect(() => {
    if (title || content || excerpt || metaTitle || metaDescription) {
      setAdaPerubahan(true);
    }
  }, [title, content, excerpt, metaTitle, metaDescription]);

  // Periksa draf tersimpan saat form dibuka
  useEffect(() => {
    const draft = ambilDraft<typeof isiForm>(kunciDraft);

    if (!draft) return;

    // Untuk mode edit, hanya tawarkan kalau draf lebih baru dari data server
    if (isEdit && post) {
      const waktuServer = new Date(post.updatedAt ?? 0).getTime();
      if (draft.waktu <= waktuServer) {
        hapusDraft(kunciDraft);
        return;
      }
    }

    setTawaranDraft(draft);
  }, [kunciDraft, isEdit, post]);

  function pulihkanDraft() {
    if (!tawaranDraft) return;

    const d = tawaranDraft.data;
    setTitle(d.title ?? "");
    setExcerpt(d.excerpt ?? "");
    setMetaTitle(d.metaTitle ?? "");
    setMetaDescription(d.metaDescription ?? "");
    setContent(d.content ?? "");
    setStatus(d.status ?? "DRAFT");
    setCategoryId(d.categoryId ?? "");
    setTawaranDraft(null);
    toast.info("Draf dipulihkan");
  }

  // mengisi form dari data artikel
  useEffect(() => {
    if (!post) return;

    setTitle(post.title);
    setExcerpt(post.excerpt ?? "");
    setMetaTitle(post.metaTitle ?? "");
    setMetaDescription(post.metaDescription ?? "");
    setContent(post.content);
    setStatus(post.status);
    setFeaturedImage(post.featuredImage);
    setOgImage(post.ogImage);
    setCategoryId(post.category?.id ?? "");
    setGallery(post.gallery?.map((g) => g.media) ?? []);
  }, [post]);

  async function save(nextStatus: "DRAFT" | "PUBLISHED") {
    const payload = {
      title,
      slug: slug || undefined,
      content,
      excerpt: excerpt || undefined,
      metaTitle: metaTitle || null,
      metaDescription: metaDescription || null,
      status: nextStatus,
      categoryId: categoryId || null,
      featuredImageId: featuredImage?.id ?? null,
      ogImageId: ogImage?.id ?? null,
      galleryIds: gallery.map((m) => m.id),
    };

    try {
      if (isEdit) {
        await updatePost.mutateAsync(payload);
      } else {
        await createPost.mutateAsync(payload);
      }

      sudahDisimpan.current = true;
      hapusDraft(kunciDraft);
      setAdaPerubahan(false);

      toast.success(
        nextStatus === "PUBLISHED" ? "Artikel diterbitkan" : "Draf tersimpan",
      );
      navigate("/artikel");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function kembali() {
    if (adaPerubahan) {
      const setuju = await confirm({
        judul: "Tinggalkan halaman ini?",
        pesan:
          "Perubahan yang belum disimpan akan tetap tersimpan sebagai draf otomatis.",
        teksSetuju: "Tinggalkan",
      });

      if (!setuju) return;
    }

    navigate("/artikel");
  }

  useEffect(() => {
    if (isEdit || slugDisentuh) return;
    setSlug(slugify(title));
  }, [title, isEdit, slugDisentuh]);

  const saving = createPost.isPending || updatePost.isPending;

  if (isEdit && isLoading) {
    return <p className="p-8 text-sm text-slate-500">Memuat artikel...</p>;
  }

  return (
    <div className="p-8">
      <button
        onClick={kembali}
        className="mb-4 flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700"
      >
        <ArrowLeft size={16} />
        Kembali ke daftar
      </button>

      <h1 className="mb-6 text-xl font-semibold text-slate-800">
        {isEdit ? "Ubah artikel" : "Tulis artikel"}
      </h1>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Judul
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Banking Day bersama PAUD Nurul Quran"
              className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-brand-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Alamat artikel
            </label>
            <div className="flex items-center rounded-md border border-slate-300 focus-within:border-brand-500">
              <span className="pl-3 text-sm text-slate-400">/artikel/</span>
              <input
                value={slug}
                onChange={(e) => {
                  setSlugDisentuh(true);
                  setSlug(e.target.value);
                }}
                className="flex-1 bg-transparent px-1 py-2 text-sm outline-none"
              />
            </div>
            {isEdit && (
              <p className="mt-1 text-xs text-amber-700">
                Mengubah ini akan memutus tautan lama yang sudah tersebar.
              </p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Ringkasan
            </label>
            <textarea
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              rows={2}
              placeholder="Satu atau dua kalimat yang tampil di daftar artikel"
              className="w-full resize-none rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
          </div>
          {tawaranDraft && (
            <div className="mb-4 flex items-center justify-between rounded-md border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="text-sm text-amber-900">
                Ada tulisan yang belum tersimpan dari{" "}
                {new Date(tawaranDraft.waktu).toLocaleString("id-ID", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
                .
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    hapusDraft(kunciDraft);
                    setTawaranDraft(null);
                  }}
                  className="rounded-md px-3 py-1.5 text-sm text-amber-800 hover:bg-amber-100"
                >
                  Abaikan
                </button>
                <button
                  onClick={pulihkanDraft}
                  className="rounded-md bg-amber-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-700"
                >
                  Pulihkan
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Isi artikel
            </label>
            <RichTextEditor value={content} onChange={setContent} />
          </div>
        </div>

        <aside className="space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="mb-3 text-sm font-medium text-slate-700">
              Gambar utama
            </p>
            <FeaturedImagePicker
              value={featuredImage}
              onChange={setFeaturedImage}
            />
          </div>

          {/* Galeri */}
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="mb-3 text-sm font-medium text-slate-700">Galeri</p>

            <GalleryPicker value={gallery} onChange={setGallery} />
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Kategori
            </label>

            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
            >
              <option value="">Tanpa kategori</option>
              {categories?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            {categories && categories.length === 0 && (
              <p className="mt-2 text-xs text-slate-500">
                Belum ada kategori.{" "}
                <Link to="/kategori" className="text-brand-600 hover:underline">
                  Buat kategori
                </Link>
              </p>
            )}
          </div>

          <div className="space-y-4 rounded-lg border border-slate-200 bg-white p-4">
            <div>
              <p className="text-sm font-medium text-slate-700">
                Optimasi mesin pencari
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Kosongkan untuk memakai judul dan ringkasan artikel.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Meta title
              </label>
              <input
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
              <p
                className={`mt-1 text-xs ${metaTitle.length > 60 ? "text-red-600" : metaTitle.length > 55 ? "text-amber-600" : "text-emerald-600"}`}
              >
                {metaTitle.length}/60 karakter
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Meta description
              </label>
              <textarea
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                rows={3}
                className="w-full resize-none rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
              <p
                className={`mt-1 text-xs ${metaDescription.length > 160 ? "text-red-600" : metaDescription.length > 145 ? "text-amber-600" : "text-emerald-600"}`}
              >
                {metaDescription.length}/160 karakter
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-slate-600">
                Pratinjau di Google
              </p>
              <div className="rounded-md border border-slate-200 p-3">
                <p className="truncate text-xs text-slate-500">
                  gunungrizki.co.id › artikel › {slug || "slug-artikel"}
                </p>
                <p className="mt-0.5 truncate text-base text-blue-800">
                  {metaTitle || title || "Judul artikel"}
                </p>
                <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">
                  {metaDescription ||
                    excerpt ||
                    "Deskripsi akan diambil dari ringkasan artikel."}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-medium text-slate-600">
                Gambar Open Graph
              </p>
              <FeaturedImagePicker value={ogImage} onChange={setOgImage} />
            </div>
          </div>

          {isEdit && (
            <button
              type="button"
              onClick={async () => {
                try {
                  const res = await api.post(`/posts/${id}/preview-token`);
                  const url = `${import.meta.env.VITE_SITE_URL}/pratinjau/${res.data.previewToken}`;
                  await navigator.clipboard.writeText(url);
                  toast.success("Tautan pratinjau disalin");
                } catch (err) {
                  toast.error(getApiErrorMessage(err));
                }
              }}
              className="w-full rounded-md border border-slate-300 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              Salin tautan pratinjau
            </button>
          )}
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="mb-1 text-sm font-medium text-slate-700">Status</p>
            <p className="mb-3 text-xs text-slate-500">
              {status === "PUBLISHED"
                ? "Artikel ini tampil di website."
                : "Draf hanya terlihat di panel ini."}
            </p>

            <div className="space-y-2">
              {terakhirSimpan && (
                <p className="mb-2 text-xs text-slate-400">
                  Tersimpan otomatis{" "}
                  {terakhirSimpan.toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              )}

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
          </div>

          {isEdit && id && (
            <div className="rounded-lg border border-slate-200 bg-white p-4">
              <p className="mb-3 text-sm font-medium text-slate-700">
                Riwayat perubahan
              </p>
              <RevisionPanel
                postId={id}
                isiSekarang={content}
                onRestored={() => {
                  queryClient.invalidateQueries({ queryKey: ["posts", id] });
                }}
              />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

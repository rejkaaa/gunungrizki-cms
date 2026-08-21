import { useEffect, useState } from "react";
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

export function PostFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const { data: post, isLoading } = usePost(id);
  const createPost = useCreatePost();
  const updatePost = useUpdatePost(id ?? "");

  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("DRAFT");
  const [featuredImage, setFeaturedImage] = useState<Media | null>(null);
  const [error, setError] = useState("");

  const queryClient = useQueryClient();

  const { data: categories } = useCategories();
  const [categoryId, setCategoryId] = useState("");

  useEffect(() => {
    if (!post) return;

    setTitle(post.title);
    setExcerpt(post.excerpt ?? "");
    setContent(post.content);
    setStatus(post.status);
    setFeaturedImage(post.featuredImage);
    setCategoryId(post.category?.id ?? "");
  }, [post]);

  async function save(nextStatus: "DRAFT" | "PUBLISHED") {
    setError("");

    const payload = {
      title,
      content,
      excerpt: excerpt || undefined,
      status: nextStatus,
      featuredImageId: featuredImage?.id ?? null,
      categoryId: categoryId || null,
    };

    try {
      if (isEdit) {
        await updatePost.mutateAsync(payload);
      } else {
        await createPost.mutateAsync(payload);
      }

      navigate("/artikel");
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  }

  const saving = createPost.isPending || updatePost.isPending;

  if (isEdit && isLoading) {
    return <p className="p-8 text-sm text-slate-500">Memuat artikel...</p>;
  }

  return (
    <div className="p-8">
      <button
        onClick={() => navigate("/artikel")}
        className="mb-4 flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700"
      >
        <ArrowLeft size={16} />
        Kembali ke daftar
      </button>

      <h1 className="mb-6 text-xl font-semibold text-slate-800">
        {isEdit ? "Ubah artikel" : "Tulis artikel"}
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
              placeholder="Contoh: Banking Day bersama PAUD Nurul Quran"
              className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-brand-500"
            />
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
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="mb-1 text-sm font-medium text-slate-700">Status</p>
            <p className="mb-3 text-xs text-slate-500">
              {status === "PUBLISHED"
                ? "Artikel ini tampil di website."
                : "Draf hanya terlihat di panel ini."}
            </p>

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

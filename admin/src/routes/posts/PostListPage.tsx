import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Trash2, Pencil } from "lucide-react";
import { usePosts, useDeletePost } from "@/features/posts/usePosts";
import { getApiErrorMessage } from "@/lib/api";
import { useCategories } from "@/features/categories/useCategories";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/ConfirmDialog";

export function PostListPage() {
  const [page, setPage] = useState(1);
  const [filterKategori, setFilterKategori] = useState("");

  const { data, isLoading, isError, error } = usePosts(page, filterKategori);
  const { data: categories } = useCategories();
  const deletePost = useDeletePost();
  const confirm = useConfirm();

  async function handleDelete(id: string, title: string) {
    const setuju = await confirm({
      judul: "Hapus artikel",
      pesan: `"${title}" akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.`,
      teksSetuju: "Hapus",
      berbahaya: true,
    });

    if (!setuju) return;

    try {
      await deletePost.mutateAsync(id);
      toast.success("Artikel dihapus");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-slate-800">Artikel</h1>

        <Link
          to="/artikel/baru"
          className="flex items-center gap-2 rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          <Plus size={16} />
          Tulis artikel
        </Link>
      </div>
      <div className="mb-4 flex items-center gap-3">
        <select
          value={filterKategori}
          onChange={(e) => {
            setFilterKategori(e.target.value);
            setPage(1);
          }}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
        >
          <option value="">Semua kategori</option>
          {categories?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c._count?.posts ?? 0})
            </option>
          ))}
        </select>

        {filterKategori && (
          <button
            onClick={() => {
              setFilterKategori("");
              setPage(1);
            }}
            className="text-sm text-slate-500 hover:text-slate-700"
          >
            Hapus penyaring
          </button>
        )}
      </div>

      {isLoading && <p className="text-sm text-slate-500">Memuat artikel...</p>}

      {isError && (
        <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {getApiErrorMessage(error)}
        </p>
      )}

      {data && data.data.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 p-12 text-center">
          <p className="text-slate-600">Belum ada artikel.</p>
          <Link
            to="/artikel/baru"
            className="mt-2 inline-block text-sm font-medium text-brand-600 hover:underline"
          >
            Tulis artikel pertama
          </Link>
        </div>
      )}

      {data && data.data.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">Judul</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Penulis</th>
                <th className="px-4 py-3 font-medium">Tanggal</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.data.map((post) => (
                <tr key={post.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">{post.title}</p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <span className="text-xs text-slate-400">
                        /{post.slug}
                      </span>
                      {post.category && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
                          {post.category.name}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        post.status === "PUBLISHED"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {post.status === "PUBLISHED" ? "Terbit" : "Draf"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {post.author.name}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {new Date(post.createdAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Link
                        to={`/artikel/${post.id}`}
                        className="rounded p-2 text-slate-500 hover:bg-slate-100"
                        title="Ubah"
                      >
                        <Pencil size={16} />
                      </Link>
                      <button
                        onClick={() => handleDelete(post.id, post.title)}
                        className="rounded p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                        title="Hapus"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.meta.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <p className="text-slate-500">
            Halaman {data.meta.page} dari {data.meta.totalPages}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => p - 1)}
              disabled={page === 1}
              className="rounded-md border border-slate-300 px-3 py-1.5 disabled:opacity-40 hover:bg-slate-100"
            >
              Sebelumnya
            </button>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={page >= data.meta.totalPages}
              className="rounded-md border border-slate-300 px-3 py-1.5 disabled:opacity-40 hover:bg-slate-100"
            >
              Berikutnya
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

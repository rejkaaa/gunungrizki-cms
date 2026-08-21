import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2, CornerDownRight } from "lucide-react";
import {
  usePages,
  useDeletePage,
  type PageSummary,
} from "@/features/pages/usePages";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/ConfirmDialog";

export function PageListPage() {
  const { data: pages, isLoading, isError, error } = usePages();
  const deletePage = useDeletePage();

  const confirm = useConfirm();

  async function handleDelete(page: PageSummary) {
    const jumlahAnak = page.children?.length ?? 0;

    const setuju = await confirm({
      judul: "Hapus halaman",
      pesan:
        jumlahAnak > 0
          ? `"${page.title}" akan dihapus. ${jumlahAnak} sub-halaman akan naik menjadi halaman tingkat atas.`
          : `"${page.title}" akan dihapus permanen.`,
      teksSetuju: "Hapus",
      berbahaya: true,
    });

    if (!setuju) return;

    try {
      const res = await deletePage.mutateAsync(page.id);
      toast.success(res.data.message);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  function Baris({
    page,
    anak = false,
  }: {
    page: PageSummary;
    anak?: boolean;
  }) {
    return (
      <tr className="hover:bg-slate-50">
        <td className="px-4 py-3">
          <div className={anak ? "flex items-center gap-2 pl-6" : ""}>
            {anak && <CornerDownRight size={14} className="text-slate-400" />}
            <div>
              <p className="font-medium text-slate-800">{page.title}</p>
              <p className="text-xs text-slate-400">/{page.slug}</p>
            </div>
          </div>
        </td>
        <td className="px-4 py-3">
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
              page.status === "PUBLISHED"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {page.status === "PUBLISHED" ? "Terbit" : "Draf"}
          </span>
        </td>
        <td className="px-4 py-3 text-slate-500">{page.order}</td>
        <td className="px-4 py-3">
          <div className="flex justify-end gap-1">
            <Link
              to={`/halaman/${page.id}`}
              className="rounded p-2 text-slate-500 hover:bg-slate-100"
              title="Ubah"
            >
              <Pencil size={16} />
            </Link>
            <button
              onClick={() => handleDelete(page)}
              className="rounded p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
              title="Hapus"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-800">Halaman</h1>
          <p className="mt-1 text-sm text-slate-500">
            Halaman statis seperti Profil, Sejarah, dan Visi Misi.
          </p>
        </div>

        <Link
          to="/halaman/baru"
          className="flex items-center gap-2 rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          <Plus size={16} />
          Buat halaman
        </Link>
      </div>

      {isLoading && <p className="text-sm text-slate-500">Memuat halaman...</p>}

      {isError && (
        <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {getApiErrorMessage(error)}
        </p>
      )}

      {pages && pages.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 p-12 text-center">
          <p className="text-slate-600">Belum ada halaman.</p>
          <Link
            to="/halaman/baru"
            className="mt-2 inline-block text-sm font-medium text-brand-600 hover:underline"
          >
            Buat halaman pertama
          </Link>
        </div>
      )}

      {pages && pages.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">Judul</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Urutan</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pages.map((page) => (
                <>
                  <Baris key={page.id} page={page} />
                  {page.children?.map((anak) => (
                    <Baris key={anak.id} page={anak} anak />
                  ))}
                </>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

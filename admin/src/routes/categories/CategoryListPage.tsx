import { useState } from "react";
import { Plus, Pencil, Trash2, Check, X } from "lucide-react";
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

export function CategoryListPage() {
  const { data: categories, isLoading } = useCategories();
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

  function BarisKategori({ category }: { category: Category }) {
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
        judul: "Hapus kategori",
        pesan:
          jumlah > 0
            ? `"${category.name}" akan dihapus. ${jumlah} artikel akan kehilangan kategorinya, tapi artikelnya tetap ada.`
            : `"${category.name}" akan dihapus permanen.`,
        teksSetuju: "Hapus",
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
        <tr className="bg-slate-50">
          <td className="px-4 py-2">
            <input
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              autoFocus
              className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm outline-none focus:border-brand-500"
            />
          </td>
          <td className="px-4 py-2">
            <input
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm outline-none focus:border-brand-500"
            />
          </td>
          <td className="px-4 py-2 text-slate-500">
            {category._count?.posts ?? 0}
          </td>
          <td className="px-4 py-2">
            <div className="flex justify-end gap-1">
              <button
                onClick={simpan}
                disabled={updateCategory.isPending || !nama.trim()}
                className="rounded p-2 text-emerald-600 hover:bg-emerald-50 disabled:opacity-40"
                title="Simpan"
              >
                <Check size={16} />
              </button>
              <button
                onClick={batal}
                className="rounded p-2 text-slate-500 hover:bg-slate-100"
                title="Batal"
              >
                <X size={16} />
              </button>
            </div>
          </td>
        </tr>
      );
    }

    return (
      <tr className="hover:bg-slate-50">
        <td className="px-4 py-3">
          <p className="font-medium text-slate-800">{category.name}</p>
          <p className="text-xs text-slate-400">/{category.slug}</p>
        </td>

        <td className="px-4 py-3 text-slate-600">
          {category.description || (
            <span className="text-slate-400">&mdash;</span>
          )}
        </td>

        <td className="px-4 py-3 text-slate-500">
          {category._count?.posts ?? 0}
        </td>

        <td className="px-4 py-3">
          <div className="flex justify-end gap-1">
            <button
              onClick={() => setEdit(true)}
              className="rounded p-2 text-slate-500 hover:bg-slate-100"
              title="Ubah"
            >
              <Pencil size={16} />
            </button>
            <button
              onClick={hapus}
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
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-slate-800">
          Kategori Artikel
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Pengelompokan artikel seperti Event &amp; Kegiatan dan Tips Finansial.
        </p>
      </div>

      {/* Form tambah */}
      <div className="mb-6 rounded-lg border border-slate-200 bg-white p-4">
        <p className="mb-3 text-sm font-medium text-slate-700">
          Tambah kategori
        </p>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && tambah()}
            placeholder="Nama kategori"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 sm:w-56"
          />

          <input
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && tambah()}
            placeholder="Deskripsi singkat (opsional)"
            className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
          />

          <button
            onClick={tambah}
            disabled={createCategory.isPending || !nama.trim()}
            className="flex items-center justify-center gap-2 rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            <Plus size={16} />
            Tambah
          </button>
        </div>
      </div>

      {isLoading && (
        <p className="text-sm text-slate-500">Memuat kategori...</p>
      )}

      {categories && categories.length === 0 && (
        <p className="rounded-lg border border-dashed border-slate-300 p-12 text-center text-slate-500">
          Belum ada kategori. Tambahkan lewat form di atas.
        </p>
      )}

      {categories && categories.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">Nama</th>
                <th className="px-4 py-3 font-medium">Deskripsi</th>
                <th className="w-24 px-4 py-3 font-medium">Artikel</th>
                <th className="w-24 px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categories.map((category) => (
                <BarisKategori key={category.id} category={category} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

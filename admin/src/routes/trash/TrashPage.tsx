import { useEffect, useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthContext";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import {
  getApiErrorMessage,
  getTrashDocuments,
  getTrashPages,
  getTrashPosts,
  getTrashProducts,
  permanentlyDeleteTrashItem,
  restoreTrashItem,
  type TrashItem,
  type TrashTab,
} from "@/lib/api";

const TABS: { key: TrashTab; label: string }[] = [
  { key: "posts", label: "Artikel" },
  { key: "pages", label: "Halaman" },
  { key: "products", label: "Produk" },
  { key: "documents", label: "Dokumen" },
];

function formatWaktu(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function sisaHari(iso: string) {
  const batas = new Date(iso);
  batas.setDate(batas.getDate() + 30);
  return Math.max(
    0,
    Math.ceil((batas.getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
  );
}

export function TrashPage() {
  const { user } = useAuth();
  const confirm = useConfirm();
  const [tab, setTab] = useState<TrashTab>("posts");
  const [items, setItems] = useState<TrashItem[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadItems() {
    setLoading(true);

    try {
      const response = await (
        tab === "posts"
          ? getTrashPosts()
          : tab === "pages"
            ? getTrashPages()
            : tab === "products"
              ? getTrashProducts()
              : getTrashDocuments()
      );

      setItems(response.data);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadItems();
  }, [tab]);

  async function pulihkan(id: string) {
    try {
      await restoreTrashItem(tab, id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      toast.success("Item berhasil dipulihkan");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function hapusPermanen(item: TrashItem) {
    if (user?.role !== "ADMIN") return;

    const nama = item.title ?? item.name ?? item.filename ?? "item ini";
    const setuju = await confirm({
      judul: "Hapus permanen?",
      pesan: `\"${nama}\" akan dihapus permanen dan tidak dapat dipulihkan.`,
      teksSetuju: "Hapus permanen",
      berbahaya: true,
    });

    if (!setuju) return;

    try {
      await permanentlyDeleteTrashItem(tab, item.id);
      setItems((prev) => prev.filter((value) => value.id !== item.id));
      toast.success("Item dihapus permanen");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <section className="p-8">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-slate-800">
          Tempat Sampah
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Item akan dihapus permanen setelah 30 hari.
        </p>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-md px-4 py-2 text-sm font-medium ${
              tab === item.key
                ? "bg-brand-600 text-white"
                : "border border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading && (
        <p className="text-sm text-slate-500">Memuat tempat sampah...</p>
      )}

      {!loading && items.length === 0 && (
        <p className="rounded-lg border border-dashed border-slate-300 p-12 text-center text-slate-500">
          Tidak ada item di tempat sampah.
        </p>
      )}

      {!loading && items.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="divide-y divide-slate-100">
            {items.map((item) => {
              const nama = item.title ?? item.name ?? item.filename ?? "-";

              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-4 p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-800">
                      {nama}
                    </p>
                    {item.year && (
                      <p className="text-sm text-slate-500">
                        Tahun {item.year}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-slate-400">
                      Dihapus {formatWaktu(item.deletedAt)} · tersisa {sisaHari(item.deletedAt)} hari
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => pulihkan(item.id)}
                      className="flex items-center gap-1.5 rounded-md border border-emerald-200 px-3 py-2 text-sm text-emerald-700 hover:bg-emerald-50"
                    >
                      <RotateCcw size={15} />
                      Pulihkan
                    </button>

                    {user?.role === "ADMIN" && (
                      <button
                        type="button"
                        onClick={() => hapusPermanen(item)}
                        className="flex items-center gap-1.5 rounded-md border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={15} />
                        Hapus permanen
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

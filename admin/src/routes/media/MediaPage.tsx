import { useState } from "react";
import {
  useMediaList,
  mediaUrl,
  useDeleteMedia,
} from "@/features/media/useMedia";
import axios from "axios";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { getApiErrorMessage } from "@/lib/api";
import type { Media } from "@/features/posts/usePosts";
import { BulkUpload } from "@/features/media/BulkUpload";
import { Trash2 } from "lucide-react";

export function MediaPage() {
  const [search, setSearch] = useState("");
  const { data, isLoading } = useMediaList(1, search);
  const deleteMedia = useDeleteMedia();
  const confirm = useConfirm();

  async function hapusMedia(media: Media) {
    try {
      await deleteMedia.mutateAsync({ id: media.id });
      toast.success("Gambar dihapus");
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        const data = err.response.data;

        const daftar = data.pemakaian
          .slice(0, 5)
          .map((p: any) => `• ${p.jenis}: ${p.judul} (${p.peran})`)
          .join("\n");

        const sisa =
          data.pemakaian.length > 5
            ? `\n...dan ${data.pemakaian.length - 5} lainnya`
            : "";

        const setuju = await confirm({
          judul: "Gambar sedang dipakai",
          pesan: `Gambar ini dipakai di ${data.pemakaian.length} tempat:\n\n${daftar}${sisa}\n\nMenghapusnya akan membuat konten tersebut kehilangan gambar.`,
          teksSetuju: "Tetap hapus",
          berbahaya: true,
        });

        if (!setuju) return;

        await deleteMedia.mutateAsync({ id: media.id, paksa: true });
        toast.success("Gamber dihapus");
        return;
      }

      toast.error(getApiErrorMessage(err));
    }
  }

  return (
    <div className="p-8">
      <h1 className="mb-6 text-xl font-semibold text-slate-800">Media</h1>

      <BulkUpload />

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Cari nama berkas"
        className="mb-6 w-72 rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
      />

      {isLoading && <p className="text-sm text-slate-500">Memuat media...</p>}

      {data && data.data.length === 0 && (
        <p className="py-12 text-center text-sm text-slate-500">
          Belum ada gambar. Unggah lewat kotak di atas.
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {data?.data.map((media) => (
          <div
            key={media.id}
            className="group relative overflow-hidden rounded-md border border-slate-200 bg-white"
          >
            <img
              src={mediaUrl(media, "thumb")}
              alt={media.alt ?? ""}
              className="aspect-square w-full object-cover"
            />

            <button
              type="button"
              onClick={() => hapusMedia(media)}
              disabled={deleteMedia.isPending}
              className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-slate-600 opacity-0 shadow transition group-hover:opacity-100 hover:text-red-600 disabled:opacity-50"
              title="Hapus gambar"
            >
              <Trash2 size={14} />
            </button>

            <p className="truncate px-2 py-1.5 text-xs text-slate-500">
              {media.filename}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

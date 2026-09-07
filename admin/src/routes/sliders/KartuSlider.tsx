import { useEffect, useState } from "react";
import {
  ChevronUp,
  ChevronDown,
  Trash2,
  Eye,
  EyeOff,
  RefreshCw,
} from "lucide-react";
import {
  useUpdateSlider,
  useDeleteSlider,
  type Slider,
} from "@/features/sliders/useSliders";
import { MediaDialog } from "@/components/media/FeaturedImagePicker";
import { mediaUrl } from "@/features/media/useMedia";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/ConfirmDialog";

type Props = {
  slider: Slider;
  index: number;
  total: number;
  onGeser: (index: number, arah: -1 | 1) => void;
};

export function KartuSlider({ slider, index, total, onGeser }: Props) {
  const updateSlider = useUpdateSlider();
  const deleteSlider = useDeleteSlider();

  const [gantiGambar, setGantiGambar] = useState(false);
  const confirm = useConfirm();
  const [title, setTitle] = useState(slider.title ?? "");
  const [subtitle, setSubtitle] = useState(slider.subtitle ?? "");
  const [linkUrl, setLinkUrl] = useState(slider.linkUrl ?? "");
  const [linkText, setLinkText] = useState(slider.linkText ?? "");

  // Selaraskan kembali kalau data server berubah (misalnya setelah reorder)
  useEffect(() => {
    setTitle(slider.title ?? "");
    setSubtitle(slider.subtitle ?? "");
    setLinkUrl(slider.linkUrl ?? "");
    setLinkText(slider.linkText ?? "");
  }, [
    slider.id,
    slider.title,
    slider.subtitle,
    slider.linkUrl,
    slider.linkText,
  ]);

  async function simpan(payload: Record<string, unknown>) {
    try {
      await updateSlider.mutateAsync({ id: slider.id, ...payload });
      return true;
    } catch (err) {
      toast.error(getApiErrorMessage(err));
      return false;
    }
  }

  /** Simpan hanya kalau nilainya benar-benar berubah. */
  function simpanJikaBerubah(
    field: "title" | "subtitle" | "linkUrl" | "linkText",
    nilai: string,
  ) {
    const lama = slider[field] ?? "";
    if (nilai === lama) return;

    simpan({ [field]: nilai || null });
  }

  async function hapus() {
    const setuju = await confirm({
      judul: "Hapus banner",
      pesan: "Banner ini akan dihapus dari beranda secara permanen.",
      teksSetuju: "Hapus",
      berbahaya: true,
    });

    if (!setuju) return;

    try {
      await deleteSlider.mutateAsync(slider.id);
      toast.success("Banner dihapus");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  return (
    <div
      className={`overflow-hidden rounded-lg border bg-white transition ${
        slider.isActive ? "border-slate-200" : "border-slate-200 opacity-60"
      }`}
    >
      <div className="flex flex-col gap-4 p-4 sm:flex-row">
        {/* Pratinjau gambar */}
        <div className="relative w-full shrink-0 sm:w-64">
          <img
            src={mediaUrl(slider.image, "medium")}
            alt={slider.image.alt ?? ""}
            className="aspect-[21/9] w-full rounded-md object-cover"
          />

          <button
            onClick={() => setGantiGambar(true)}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-300 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw size={13} />
            Ganti gambar
          </button>
        </div>

        {/* Field */}
        <div className="flex-1 space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Judul
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => simpanJikaBerubah("title", title)}
              placeholder="Kosongkan untuk menampilkan gambar saja"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Subjudul
            </label>
            <input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              onBlur={() => simpanJikaBerubah("subtitle", subtitle)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Tautan tombol
              </label>
              <input
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                onBlur={() => simpanJikaBerubah("linkUrl", linkUrl)}
                placeholder="/produk/tabungan-rizki"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Teks tombol
              </label>
              <input
                value={linkText}
                onChange={(e) => setLinkText(e.target.value)}
                onBlur={() => simpanJikaBerubah("linkText", linkText)}
                placeholder="Selengkapnya"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            </div>
          </div>
        </div>

        {/* Aksi */}
        <div className="flex shrink-0 flex-row gap-1 sm:flex-col">
          <button
            onClick={() => onGeser(index, -1)}
            disabled={index === 0}
            title="Naikkan urutan"
            className="rounded p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
          >
            <ChevronUp size={16} />
          </button>

          <button
            onClick={() => onGeser(index, 1)}
            disabled={index === total - 1}
            title="Turunkan urutan"
            className="rounded p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
          >
            <ChevronDown size={16} />
          </button>

          <button
            className="rounded p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
            onClick={async () => {
              const aktifBaru = !slider.isActive;
              const berhasil = await simpan({ isActive: aktifBaru });
              if (!berhasil) return;

              toast.success(
                aktifBaru ? "Banner ditampilkan" : "Banner disembunyikan",
              );
            }}
          >
            {slider.isActive ? <Eye size={16} /> : <EyeOff size={16} />}
          </button>

          <button
            onClick={hapus}
            title="Hapus banner"
            className="rounded p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {/* Status */}
      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-2 text-xs">
        <span className="text-slate-500">
          Urutan #{index + 1} &middot; {slider.image.filename}
        </span>

        <span
          className={
            slider.isActive
              ? "font-medium text-emerald-700"
              : "font-medium text-slate-500"
          }
        >
          {slider.isActive ? "Tayang" : "Disembunyikan"}
        </span>
      </div>

      {gantiGambar && (
        <MediaDialog
          onClose={() => setGantiGambar(false)}
          onSelect={(media) => {
            setGantiGambar(false);
            simpan({ imageId: media.id });
          }}
        />
      )}
    </div>
  );
}

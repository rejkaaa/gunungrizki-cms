import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import type { Media } from "@/features/posts/usePosts";
import {
  useMediaList,
  useUploadMedia,
  mediaUrl,
} from "@/features/media/useMedia";
import { getApiErrorMessage } from "@/lib/api";

type Props = {
  value: Media | null;
  onChange: (media: Media | null) => void;
};

export function FeaturedImagePicker({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);

  if (value) {
    return (
      <div className="relative">
        <img
          src={mediaUrl(value, "medium")}
          alt={value.alt ?? ""}
          className="w-full rounded-md border border-slate-200"
        />
        <button
          onClick={() => onChange(null)}
          className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-slate-600 shadow hover:text-red-600"
          title="Hapus gambar"
        >
          <X size={14} />
        </button>
        <button
          onClick={() => setOpen(true)}
          className="mt-2 w-full text-sm text-brand-600 hover:underline"
        >
          Ganti gambar
        </button>

        {open && (
          <MediaDialog
            onClose={() => setOpen(false)}
            onSelect={(m) => {
              onChange(m);
              setOpen(false);
            }}
          />
        )}
      </div>
    );
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex w-full flex-col items-center gap-2 rounded-md border border-dashed border-slate-300 py-8 text-slate-500 hover:border-brand-500 hover:text-brand-600"
      >
        <ImagePlus size={22} />
        <span className="text-sm">Pilih gambar</span>
      </button>

      {open && (
        <MediaDialog
          onClose={() => setOpen(false)}
          onSelect={(m) => {
            onChange(m);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

export function MediaDialog({
  onClose,
  onSelect,
}: {
  onClose: () => void;
  onSelect: (media: Media) => void;
}) {
  const [search, setSearch] = useState("");
  const { data, isLoading } = useMediaList(1, search);
  const upload = useUploadMedia();
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError("");

    try {
      const media = await upload.mutateAsync(file);
      onSelect(media);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[80vh] w-full max-w-3xl flex-col rounded-lg bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 p-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama berkas"
            className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
          />

          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFile}
            className="hidden"
          />
          <button
            onClick={() => fileInput.current?.click()}
            disabled={upload.isPending}
            className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {upload.isPending ? "Mengunggah..." : "Unggah gambar"}
          </button>

          <button
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <p className="border-b border-red-100 bg-red-50 px-4 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex-1 overflow-y-auto p-4">
          {isLoading && (
            <p className="text-sm text-slate-500">Memuat media...</p>
          )}

          {data && data.data.length === 0 && (
            <p className="py-12 text-center text-sm text-slate-500">
              Belum ada gambar. Unggah gambar pertama lewat tombol di atas.
            </p>
          )}

          <div className="grid grid-cols-4 gap-3">
            {data?.data.map((media) => (
              <button
                key={media.id}
                onClick={() => onSelect(media)}
                className="group overflow-hidden rounded-md border border-slate-200 hover:border-brand-500"
              >
                <img
                  src={mediaUrl(media, "thumb")}
                  alt={media.alt ?? ""}
                  className="aspect-square w-full object-cover"
                />
                <p className="truncate px-2 py-1 text-left text-xs text-slate-500">
                  {media.filename}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

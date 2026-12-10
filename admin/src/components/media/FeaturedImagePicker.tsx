import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import type { Media } from "@/features/posts/usePosts";
import {
  useInfiniteMediaList,
  useUploadMedia,
  mediaUrl,
} from "@/features/media/useMedia";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";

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
          type="button"
          onClick={() => onChange(null)}
          className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 text-slate-600 shadow hover:text-red-600"
          title="Remove image"
          aria-label="Remove image"
        >
          <X size={14} />
        </button>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-2 w-full text-sm text-brand-600 hover:underline"
        >
          Change image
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
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full flex-col items-center gap-2 rounded-md border border-dashed border-slate-300 py-8 text-slate-500 hover:border-brand-500 hover:text-brand-600"
      >
        <ImagePlus size={22} />
        <span className="text-sm">Choose image</span>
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
  multi = false,
  onSelectMulti,
}: {
  onClose: () => void;
  onSelect?: (media: Media) => void;
  multi?: boolean;
  onSelectMulti?: (media: Media[]) => void;
}) {
  const [terpilih, setTerpilih] = useState<Media[]>([]);
  const [search, setSearch] = useState("");
  const {
    data,
    isLoading,
    isError,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    refetch,
  } = useInfiniteMediaList(search);
  const mediaItems = data?.pages.flatMap((page) => page.data) ?? [];
  const seenMediaIds = new Set<string>();
  const uniqueMediaItems = mediaItems.filter((media) => {
    if (seenMediaIds.has(media.id)) return false;
    seenMediaIds.add(media.id);
    return true;
  });
  const upload = useUploadMedia();
  const fileInput = useRef<HTMLInputElement>(null);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const media = await upload.mutateAsync(file);
      toast.success("Gambar diunggah");
      onSelect?.(media);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  function klikMedia(media: Media) {
    if (!multi) {
      onSelect?.(media);
      return;
    }

    setTerpilih((prev) =>
      prev.find((m) => m.id === media.id)
        ? prev.filter((m) => m.id !== media.id)
        : [...prev, media],
    );
  }

  return (
    <div
      className="fixed inset-0 z-[10040] flex items-center justify-center bg-slate-900/50 p-4"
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
            placeholder="Search by title, filename, or tag"
            aria-label="Search media assets"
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
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={upload.isPending}
            className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
          >
            {upload.isPending ? "Uploading..." : "Upload image"}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 text-slate-500 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {isLoading && (
            <p className="text-sm text-slate-500">Loading media...</p>
          )}

          {isError && (
            <div className="py-8 text-center">
              <p className="text-sm text-red-600">Gambar gagal dimuat.</p>
              <button
                type="button"
                onClick={() => void refetch()}
                className="mt-2 text-sm font-medium text-brand-600 hover:underline"
              >
                Retry
              </button>
            </div>
          )}

          {data && uniqueMediaItems.length === 0 && !isLoading && !isError && (
            <p className="py-12 text-center text-sm text-slate-500">
              {search
                ? "Tidak ada gambar yang cocok dengan pencarian."
                : "Belum ada gambar. Unggah gambar pertama lewat tombol di atas."}
            </p>
          )}

          <div className="grid grid-cols-4 gap-3">
            {uniqueMediaItems.map((media) => {
              const urutan = terpilih.findIndex((m) => m.id === media.id);

              return (
                <button
                  type="button"
                  key={media.id}
                  onClick={() => klikMedia(media)}
                  className={`group relative overflow-hidden rounded-md border-2 ${
                    urutan >= 0
                      ? "border-brand-500"
                      : "border-slate-200 hover:border-brand-300"
                  }`}
                >
                  <img
                    src={mediaUrl(media, "thumb")}
                    alt={media.alt ?? ""}
                    className="aspect-square w-full object-cover"
                  />

                  {urutan >= 0 && (
                    <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-xs font-medium text-white">
                      {urutan + 1}
                    </span>
                  )}

                  <p className="truncate px-2 pt-1 text-left text-xs font-medium text-slate-800">
                    {media.title || media.filename}
                  </p>
                  <p className="truncate px-2 pb-1 text-left text-[11px] text-slate-600">{media.alt || media.filename}</p>
                </button>
              );
            })}
          </div>

          {uniqueMediaItems.length > 0 && (
            <div className="mt-4 flex flex-col items-center gap-2">
              <p className="text-xs text-slate-500">
                Showing {uniqueMediaItems.length} of{" "}
                {data?.pages[0]?.meta.total ?? uniqueMediaItems.length} images
              </p>
              {hasNextPage && (
                <button
                  type="button"
                  onClick={() => void fetchNextPage()}
                  disabled={isFetchingNextPage}
                  className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
                >
                  {isFetchingNextPage ? "Loading images..." : "Load more images"}
                </button>
              )}
            </div>
          )}
        </div>

        {multi && (
          <div className="flex items-center justify-between border-t border-slate-200 p-4">
            <p className="text-sm text-slate-500">
              {terpilih.length} images selected
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onSelectMulti?.(terpilih)}
                disabled={terpilih.length === 0}
                className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
              >
                Add selected
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

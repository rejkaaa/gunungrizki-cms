import { useState } from "react";
import { ImagePlus, X, ChevronLeft, ChevronRight } from "lucide-react";
import { MediaDialog } from "./FeaturedImagePicker";
import { mediaUrl } from "@/features/media/useMedia";
import type { Media } from "@/features/posts/usePosts";

type Props = {
  value: Media[];
  onChange: (media: Media[]) => void;
};

export function GalleryPicker({ value, onChange }: Props) {
  const [buka, setBuka] = useState(false);

  function geser(index: number, arah: -1 | 1) {
    const tujuan = index + arah;
    if (tujuan < 0 || tujuan >= value.length) return;

    const baru = [...value];
    [baru[index], baru[tujuan]] = [baru[tujuan], baru[index]];
    onChange(baru);
  }

  return (
    <>
      {value.length > 0 && (
        <ul className="mb-3 w-full min-w-0 max-w-full space-y-2">
          {value.map((media, i) => (
            <li
              key={media.id}
              className="flex w-full min-w-0 items-center gap-1.5 rounded-md border border-slate-200 p-2"
            >
              <img
                src={mediaUrl(media, "thumb")}
                alt={media.alt ?? ""}
                className="h-10 w-10 shrink-0 rounded object-cover"
              />

              <p
                title={media.title || media.filename}
                className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-xs text-slate-600"
              >
                {media.title || media.filename}
              </p>

              <button
                type="button"
                onClick={() => geser(i, -1)}
                disabled={i === 0}
                className="grid h-7 w-7 shrink-0 place-items-center rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30"
                aria-label={`Move ${media.title || media.filename} up`}
              >
                <ChevronLeft size={14} className="rotate-90" />
              </button>
              <button
                type="button"
                onClick={() => geser(i, 1)}
                disabled={i === value.length - 1}
                className="grid h-7 w-7 shrink-0 place-items-center rounded p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-30"
                aria-label={`Move ${media.title || media.filename} down`}
              >
                <ChevronRight size={14} className="rotate-90" />
              </button>
              <button
                type="button"
                onClick={() => onChange(value.filter((m) => m.id !== media.id))}
                className="grid h-7 w-7 shrink-0 place-items-center rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                aria-label={`Remove ${media.title || media.filename} from gallery`}
              >
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={() => setBuka(true)}
        className="flex w-full items-center justify-center gap-2 rounded-md border border-dashed border-slate-300 py-3 text-sm text-slate-500 hover:border-brand-500 hover:text-brand-600"
      >
        <ImagePlus size={16} />
        {value.length > 0 ? "Add photos" : "Choose photos"}
      </button>

      {buka && (
        <MediaDialog
          multi
          onClose={() => setBuka(false)}
          onSelectMulti={(dipilih) => {
            const idAda = new Set(value.map((m) => m.id));
            onChange([...value, ...dipilih.filter((m) => !idAda.has(m.id))]);
            setBuka(false);
          }}
        />
      )}
    </>
  );
}

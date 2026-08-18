import { useState } from "react";
import { useMediaList, mediaUrl } from "@/features/media/useMedia";

export function MediaPage() {
  const [search, setSearch] = useState("");
  const { data, isLoading } = useMediaList(1, search);

  return (
    <div className="p-8">
      <h1 className="mb-6 text-xl font-semibold text-slate-800">Media</h1>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Cari nama berkas"
        className="mb-6 w-72 rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
      />

      {isLoading && <p className="text-sm text-slate-500">Memuat media...</p>}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {data?.data.map((media) => (
          <div
            key={media.id}
            className="overflow-hidden rounded-md border border-slate-200 bg-white"
          >
            <img
              src={mediaUrl(media, "thumb")}
              alt={media.alt ?? ""}
              className="aspect-square w-full object-cover"
            />
            <p className="truncate px-2 py-1.5 text-xs text-slate-500">
              {media.filename}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Search, X } from "lucide-react";

export function SearchBox({ basePath = "/artikel" }: { basePath?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [nilai, setNilai] = useState(searchParams.get("q") ?? "");

  function cari(e: React.FormEvent) {
    e.preventDefault();

    const q = nilai.trim();
    router.push(q ? `${basePath}?q=${encodeURIComponent(q)}` : basePath);
  }

  return (
    <form onSubmit={cari} className="relative max-w-md">
      <Search
        size={18}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
      />

      <input
        value={nilai}
        onChange={(e) => setNilai(e.target.value)}
        placeholder="Cari artikel..."
        aria-label="Cari artikel"
        className="w-full rounded-full border border-slate-300 py-2.5 pl-10 pr-10 text-sm outline-none focus:border-sky-500"
      />

      {nilai && (
        <button
          type="button"
          onClick={() => {
            setNilai("");
            router.push(basePath);
          }}
          aria-label="Bersihkan pencarian"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
        >
          <X size={16} />
        </button>
      )}
    </form>
  );
}

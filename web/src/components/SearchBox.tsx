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
    <form onSubmit={cari} className="relative max-w-xl">
      <Search
        size={18}
        className="absolute left-4 top-1/2 -translate-y-1/2 text-kabut"
      />

      <input
        value={nilai}
        onChange={(e) => setNilai(e.target.value)}
        placeholder="Cari artikel..."
        aria-label="Cari artikel"
        className="w-full border-0 border-b border-[#aeb7b3] bg-transparent py-3 pl-11 pr-10 text-sm text-basalt outline-none transition placeholder:text-kabut focus:border-oranye-tombol focus:ring-0"
      />

      {nilai && (
        <button
          type="button"
          onClick={() => {
            setNilai("");
            router.push(basePath);
          }}
          aria-label="Bersihkan pencarian"
          className="absolute right-4 top-1/2 -translate-y-1/2 text-kabut hover:text-basalt"
        >
          <X size={16} />
        </button>
      )}
    </form>
  );
}

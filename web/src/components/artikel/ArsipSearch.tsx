"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import s from "./Arsip.module.css";

/** Pencarian lewat URL: ?q=kata. Tombol bersihkan kembali ke /artikel. */
export default function ArsipSearch({ initial }: { initial: string }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  useEffect(() => setV(initial), [initial]);

  return (
    <form
      className={s.search}
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        const q = v.trim();
        router.push(q ? `/artikel?q=${encodeURIComponent(q)}` : "/artikel");
      }}
    >
      <label htmlFor="cari-artikel" className="sr-only">Cari artikel</label>
      <Search size={20} aria-hidden="true" className={s.searchIcon} />
      <input id="cari-artikel" type="search" value={v} onChange={(e) => setV(e.target.value)} placeholder="Cari artikel" autoComplete="off" />
      {v ? (
        <button
          type="button"
          className={s.clear}
          aria-label="Hapus pencarian"
          onClick={() => {
            setV("");
            router.push("/artikel");
          }}
        >
          <X size={18} aria-hidden="true" />
        </button>
      ) : null}
    </form>
  );
}

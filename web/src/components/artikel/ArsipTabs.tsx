import Link from "next/link";
import type { Category } from "@/lib/api";
import s from "./Arsip.module.css";

/** Tautan "Semua" dan kategori dari API. Tanpa jumlah artikel (tidak ada data yang andal). */
export default function ArsipTabs({ categories, activeSlug }: { categories: Category[]; activeSlug?: string }) {
  return (
    <div className={s.bar}>
      <nav className={s.tabs} aria-label="Kategori artikel" data-lenis-prevent>
        <Link href="/artikel" className={`${s.tab} ${!activeSlug ? s.tabOn : ""}`} aria-current={!activeSlug ? "page" : undefined}>
          Semua
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/artikel/kategori/${c.slug}`}
            className={`${s.tab} ${activeSlug === c.slug ? s.tabOn : ""}`}
            aria-current={activeSlug === c.slug ? "page" : undefined}
          >
            {c.name}
          </Link>
        ))}
      </nav>
    </div>
  );
}

import Link from "next/link";
import type { Category } from "@/lib/api";

type Props = {
  kategori: Category[];
  /** Slug kategori yang sedang aktif. Kosongkan di halaman "semua artikel". */
  aktif?: string;
};

export function KategoriTabs({ kategori, aktif }: Props) {
  if (kategori.length === 0) return null;

  const kelasDasar = "rounded-full px-4 py-1.5 text-sm transition";
  const kelasAktif = "bg-sky-700 font-medium text-white";
  const kelasPasif =
    "border border-slate-300 text-slate-600 hover:border-sky-300 hover:text-sky-700";

  return (
    <nav className="mt-6 flex flex-wrap gap-2" aria-label="Kategori artikel">
      <Link
        href="/artikel"
        aria-current={!aktif ? "page" : undefined}
        className={`${kelasDasar} ${!aktif ? kelasAktif : kelasPasif}`}
      >
        Semua
      </Link>

      {kategori.map((c) => (
        <Link
          key={c.id}
          href={`/artikel/kategori/${c.slug}`}
          aria-current={aktif === c.slug ? "page" : undefined}
          className={`${kelasDasar} ${
            aktif === c.slug ? kelasAktif : kelasPasif
          }`}
          
        >
          {c.name}
        </Link>
      ))}
    </nav>
  );
}

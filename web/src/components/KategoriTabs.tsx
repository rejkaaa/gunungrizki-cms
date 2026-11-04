import Link from "next/link";
import type { Category } from "@/lib/api";

type Props = {
  kategori: Category[];
  /** Slug kategori yang sedang aktif. Kosongkan di halaman "semua artikel". */
  aktif?: string;
};

export function KategoriTabs({ kategori, aktif }: Props) {
  if (kategori.length === 0) return null;

  const kelasDasar = "border-b px-3 py-2 text-sm transition-colors";
  const kelasAktif = "border-oranye-tombol font-medium text-basalt";
  const kelasPasif =
    "border-transparent text-kabut hover:border-[#aeb7b3] hover:text-basalt";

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

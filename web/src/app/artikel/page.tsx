import type { Metadata } from "next";
import Link from "next/link";
import { getCategories, searchPosts } from "@/lib/api";
import { ArticleCard } from "@/components/ArticleCard";
import { Pagination } from "@/components/Pagination";
import { KategoriTabs } from "@/components/KategoriTabs";
import { SearchBox } from "@/components/SearchBox";
import { GagalMemuat, BelumAdaKonten } from "@/components/StatusKonten";

type Props = {
  searchParams: Promise<{ q?: string; page?: string }>;
};

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const { q } = await searchParams;

  // Halaman hasil pencarian tidak layak diindeks, bisa menghasilkan
  // ribuan URL sampah di indeks Google.
  if (q) {
    return {
      title: `Pencarian: ${q}`,
      robots: { index: false, follow: true },
    };
  }

  return {
    title: "Artikel",
    description:
      "Berita, tips finansial, dan informasi terbaru dari BPR Gunung Rizki Pusaka Utama.",
  };
}

export default async function ArtikelPage({ searchParams }: Props) {
  const { q, page } = await searchParams;
  const halaman = Number(page) > 0 ? Number(page) : 1;

  const [hasil, semuaKategori] = await Promise.all([
    searchPosts({ q, page: halaman }),
    getCategories(),
  ]);

  return (
    <div className="editorial-shell py-14 sm:py-16">
      <div className="max-w-2xl">
        <p className="technical-label mb-4">Kabar dan kegiatan</p>
        <h1 className="font-serif text-4xl font-medium tracking-[-0.04em] text-basalt sm:text-6xl">Artikel &amp; informasi</h1>
        <p className="mt-4 max-w-[55ch] leading-relaxed text-kabut">Informasi terbaru, kegiatan, dan panduan layanan dari BPR Gunung Rizki.</p>
      </div>

      <div className="mt-8 max-w-2xl border-y border-[#d6dcd8] py-4">
        <SearchBox />
      </div>

      {q && hasil && (
        <p className="mt-5 text-sm text-kabut">
          {hasil?.meta.total ?? 0} hasil untuk{" "}
          <span className="font-medium text-basalt">&ldquo;{q}&rdquo;</span>
        </p>
      )}

      {!q && <KategoriTabs kategori={semuaKategori ?? []} />}

      {hasil === null ? (
        <GagalMemuat pesan="Daftar artikel sedang tidak dapat dimuat" />
      ) : hasil.data.length === 0 ? (
        q ? (
          <div className="mt-12 border-t border-[#d6dcd8] py-10">
            <p className="text-kabut">
              Tidak ada artikel yang cocok dengan pencarian Anda.
            </p>
            <Link
              href="/artikel"
              className="mt-3 inline-block border-b border-oranye-tombol pb-1 text-xs font-medium text-basalt hover:text-oranye-tombol"
            >
              Lihat semua artikel
            </Link>
          </div>
        ) : (
          <BelumAdaKonten pesan="Belum ada artikel yang diterbitkan." />
        )
      ) : (
        <>
          <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {hasil.data.map((post) => (
              <ArticleCard key={post.id} post={post} />
            ))}
          </div>

          <Pagination
            halaman={hasil.meta.page}
            totalHalaman={hasil.meta.totalPages}
            basePath="/artikel"
            query={q ? { q } : undefined}
          />
        </>
      )}
    </div>
  );
}

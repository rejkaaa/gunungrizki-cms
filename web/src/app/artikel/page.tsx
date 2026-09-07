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

  // Halaman hasil pencarian tidak layak diindeks — bisa menghasilkan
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
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-2xl font-bold text-slate-800">Artikel</h1>

      <div className="mt-6">
        <SearchBox />
      </div>

      {q && hasil && (
        <p className="mt-4 text-sm text-slate-600">
          {hasil?.meta.total ?? 0} hasil untuk{" "}
          <span className="font-medium text-slate-800">&ldquo;{q}&rdquo;</span>
        </p>
      )}

      {!q && <KategoriTabs kategori={semuaKategori ?? []} />}

      {hasil === null ? (
        <GagalMemuat pesan="Daftar artikel sedang tidak dapat dimuat" />
      ) : hasil.data.length === 0 ? (
        q ? (
          <div className="mt-12 rounded-lg border border-dashed border-slate-300 p-12 text-center">
            <p className="text-slate-600">
              Tidak ada artikel yang cocok dengan pencarian Anda.
            </p>
            <Link
              href="/artikel"
              className="mt-2 inline-block text-sm text-sky-700 hover:underline"
            >
              Lihat semua artikel
            </Link>
          </div>
        ) : (
          <BelumAdaKonten pesan="Belum ada artikel yang diterbitkan." />
        )
      ) : (
        <>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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

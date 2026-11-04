import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategoryBySlug, getCategories, searchPosts } from "@/lib/api";
import { ArticleCard } from "@/components/ArticleCard";
import { Pagination } from "@/components/Pagination";
import { KategoriTabs } from "@/components/KategoriTabs";
import { BelumAdaKonten, GagalMemuat } from "@/components/StatusKonten";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const kategori = await getCategoryBySlug(slug);

  if (!kategori) {
    return { title: "Kategori tidak ditemukan" };
  }

  return {
    title: kategori.name,
    description:
      kategori.description ??
      `Kumpulan artikel ${kategori.name} dari BPR Gunung Rizki Pusaka Utama.`,
    alternates: {
      canonical: `/artikel/kategori/${slug}`,
    },
  };
}

export default async function ArsipKategoriPage({
  params,
  searchParams,
}: Props) {
  const { slug } = await params;
  const { page } = await searchParams;

  const halaman = Number(page) > 0 ? Number(page) : 1;

  const [kategori, hasil, semuaKategori] = await Promise.all([
    getCategoryBySlug(slug),
    searchPosts({ kategori: slug, page: halaman }),
    getCategories(),
  ]);

  if (!kategori) notFound();

  return (
    <div className="editorial-shell py-14 sm:py-16">
      <p className="technical-label mb-4">Arsip kategori</p>
      <h1 className="font-serif text-4xl font-medium tracking-[-0.04em] text-basalt sm:text-6xl">{kategori.name}</h1>

      {kategori.description && (
        <p className="mt-4 max-w-[55ch] text-kabut">{kategori.description}</p>
      )}

      <KategoriTabs kategori={semuaKategori ?? []} aktif={slug} />
      {hasil === null ? (
        <GagalMemuat pesan="Daftar artikel sedang tidak dapat dimuat" />
      ) : hasil.data.length === 0 ? (
        <BelumAdaKonten pesan="Belum ada artikel di kategori ini." />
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
            basePath={`/artikel/kategori/${slug}`}
          />
        </>
      )}
    </div>
  );
}

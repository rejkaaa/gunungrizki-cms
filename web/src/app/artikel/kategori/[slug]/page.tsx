import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getCategories, getCategoryBySlug, searchPosts } from "@/lib/api";
import { pageMetadata } from "@/lib/site-settings";
import { AWARDS_CATEGORY_SLUG } from "@/lib/article-data";
import { categoryDescriptionFallback, toPage } from "@/lib/arsip";
import ArsipHasil from "@/components/artikel/ArsipHasil";
import ArsipTabs from "@/components/artikel/ArsipTabs";
import s from "@/components/artikel/Arsip.module.css";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (slug === AWARDS_CATEGORY_SLUG) {
    return {
      title: "Penghargaan",
      alternates: { canonical: "/penghargaan" },
    };
  }
  const category = await getCategoryBySlug(slug);
  if (!category) return { title: "Kategori tidak ditemukan" };
  return pageMetadata({
    title: category.name,
    description: category.description ?? categoryDescriptionFallback(category.name),
    path: `/artikel/kategori/${category.slug}`,
  });
}

export default async function KategoriArtikelPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const query = await searchParams;
  if (slug === AWARDS_CATEGORY_SLUG) {
    const targetPage = toPage(query.page);
    permanentRedirect(
      targetPage > 1 ? `/penghargaan?page=${targetPage}` : "/penghargaan",
    );
  }
  const page = toPage(query.page);
  const [category, result, categories] = await Promise.all([
    getCategoryBySlug(slug),
    searchPosts({ kategori: slug, page }),
    getCategories(),
  ]);
  if (!category) notFound();

  return (
    <div className={s.page}>
      <div className={s.in}>
        <header className={s.hd}>
          <h1>{category.name}</h1>
          <div className={s.side}>{category.description ? <p>{category.description}</p> : null}</div>
        </header>
      </div>
      {categories && categories.length > 0 ? (
        <div className={s.in}>
          <ArsipTabs
            categories={categories.filter((item) => item.slug !== AWARDS_CATEGORY_SLUG)}
            activeSlug={category.slug}
          />
        </div>
      ) : null}
      <div className={`${s.in} ${s.content}`}>
        <ArsipHasil result={result} kind="kategori" basePath={`/artikel/kategori/${category.slug}`} />
      </div>
    </div>
  );
}

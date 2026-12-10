import type { Metadata } from "next";
import { getCategories, searchPosts } from "@/lib/api";
import { pageMetadata } from "@/lib/site-settings";
import { ARSIP_DESCRIPTION, ARSIP_META_DESCRIPTION, toPage } from "@/lib/arsip";
import { AWARDS_CATEGORY_SLUG } from "@/lib/article-data";
import ArsipHasil from "@/components/artikel/ArsipHasil";
import ArsipSearch from "@/components/artikel/ArsipSearch";
import ArsipTabs from "@/components/artikel/ArsipTabs";
import s from "@/components/artikel/Arsip.module.css";

type Props = { searchParams: Promise<{ q?: string; page?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  return pageMetadata({
    title: "Artikel",
    description: ARSIP_META_DESCRIPTION,
    path: "/artikel",
    // Variasi pencarian tidak masuk indeks mesin pencari.
    noindex: Boolean(q?.trim()),
  });
}

export default async function ArtikelPage({ searchParams }: Props) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const page = toPage(sp.page);
  const [result, categories] = await Promise.all([
    searchPosts({
      q: q || undefined,
      page,
      firstPageSize: q ? undefined : 4,
    }),
    getCategories(),
  ]);

  return (
    <div className={s.page}>
      <div className={s.in}>
        <header className={s.hd}>
          <h1>Artikel</h1>
          <div className={s.side}>
            <p>{ARSIP_DESCRIPTION}</p>
            <ArsipSearch initial={q} />
          </div>
        </header>
      </div>
      {!q && categories && categories.length > 0 ? (
        <div className={s.in}>
          <ArsipTabs categories={categories.filter((category) => category.slug !== AWARDS_CATEGORY_SLUG)} />
        </div>
      ) : null}
      <div className={`${s.in} ${s.content}`}>
        <ArsipHasil result={result} q={q || undefined} kind="semua" basePath="/artikel" query={q ? { q } : undefined} />
      </div>
    </div>
  );
}

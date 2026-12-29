import type { Metadata } from "next";
import HomeArticles from "@/components/home/HomeArticles";
import HomeLanding from "@/components/home/HomeLanding";
import { pickHomeArticles, toArticleCards } from "@/lib/article-data";
import { PALETTES, SERVICE_GROUPS, toHeroSlides } from "@/lib/home-data";
import { getActiveSliders, getProductCategories, getPublishedPostSummaries, mediaUrl } from "@/lib/api";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const [posts, banners, categories] = await Promise.all([
    getPublishedPostSummaries(),
    getActiveSliders(),
    getProductCategories(),
  ]);
  const groups = categories === null
    ? SERVICE_GROUPS
    : categories.map((category, index) => ({
        key: category.id,
        name: category.name,
        description: category.description || "Lihat produk yang tersedia dalam kategori ini.",
        href: `/produk/${category.slug}`,
        palette: PALETTES[index % PALETTES.length],
        image: category.image ? mediaUrl(category.image, "large") : undefined,
        imageFocalX: category.imageFocalX ?? 50,
        imageFocalY: category.imageFocalY ?? 50,
      }));
  const { event, info } = pickHomeArticles(toArticleCards(posts));

  return (
    <HomeLanding slides={toHeroSlides(banners)} groups={groups}>
      <HomeArticles event={event} info={info} unavailable={posts === null} />
    </HomeLanding>
  );
}

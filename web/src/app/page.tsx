import HomeArticles from "@/components/home/HomeArticles";
import HomeLanding from "@/components/home/HomeLanding";
import { pickHomeArticles, toArticleCards } from "@/lib/article-data";
import { PALETTES, SERVICE_GROUPS, toHeroSlides } from "@/lib/home-data";
import { getActiveSliders, getProductCategories, getPublishedPosts } from "@/lib/api";

export default async function HomePage() {
  const [posts, banners, categories] = await Promise.all([
    getPublishedPosts(),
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
      }));
  const { event, info } = pickHomeArticles(toArticleCards(posts));

  return (
    <HomeLanding slides={toHeroSlides(banners)} groups={groups}>
      <HomeArticles event={event} info={info} unavailable={posts === null} />
    </HomeLanding>
  );
}

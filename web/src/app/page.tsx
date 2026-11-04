import HomeArticles from "@/components/home/HomeArticles";
import HomeLanding from "@/components/home/HomeLanding";
import { pickHomeArticles, toArticleCards } from "@/lib/article-data";
import { toHeroSlides } from "@/lib/home-data";
import { getActiveSliders, getPublishedPosts } from "@/lib/api";

export default async function HomePage() {
  const [posts, banners] = await Promise.all([
    getPublishedPosts(),
    getActiveSliders(),
  ]);
  const { event, info } = pickHomeArticles(toArticleCards(posts));

  return (
    <HomeLanding slides={toHeroSlides(banners)}>
      <HomeArticles event={event} info={info} unavailable={posts === null} />
    </HomeLanding>
  );
}

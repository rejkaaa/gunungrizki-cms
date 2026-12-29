import { mediaUrl, type PublishedPostSummary } from "@/lib/api";
import { AWARDS_CATEGORY_SLUG } from "./article-constants";

export { AWARDS_CATEGORY_SLUG } from "./article-constants";

export type ArticleCard = {
  slug: string;
  title: string;
  excerpt?: string;
  category: string;
  /** Tanggal terformat, mis. "15 November 2026". */
  date?: string;
  iso?: string;
  images: string[];
  imageObjectPosition?: string;
  isEvent: boolean;
  isAward: boolean;
};

/** Kategori CMS yang dianggap event (tidak peka huruf besar/kecil). */
export const EVENT_CATEGORY = "event";

export function categoriesOfPost(post: Pick<PublishedPostSummary, "categories" | "category">) {
  return post.categories?.length ? post.categories : post.category ? [post.category] : [];
}

const fmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function toArticleCards(posts: readonly PublishedPostSummary[] | null | undefined): ArticleCard[] {
  return (posts ?? []).map((p) => {
    const categories = categoriesOfPost(p);
    const categoryNames = categories.map((category) => category.name);
    const categorySlugs = categories.map((category) => category.slug.toLowerCase());
    const d = p.publishedAt ? new Date(p.publishedAt) : null;
    const iso = d && !Number.isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : undefined;
    const galleryImages = (p.gallery ?? [])
      .slice()
      .sort((a, b) => a.order - b.order)
      .map(({ media }) => mediaUrl(media, "medium"));
    const images = galleryImages.length > 0
      ? galleryImages
      : p.featuredImage
        ? [mediaUrl(p.featuredImage, "medium")]
        : [];

    return {
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt ?? undefined,
      category: categoryNames.join(" · "),
      date: iso ? fmt.format(new Date(`${iso}T00:00:00Z`)) : undefined,
      iso,
      images,
      imageObjectPosition:
        galleryImages.length === 0 && p.featuredImage
          ? `${p.featuredImageFocalX ?? 50}% ${p.featuredImageFocalY ?? 50}%`
          : undefined,
      isEvent: categorySlugs.some((slug) => slug.includes(EVENT_CATEGORY)),
      isAward: categorySlugs.includes(AWARDS_CATEGORY_SLUG),
    };
  });
}

/** Artikel Event/Penghargaan terbaru sebagai utama, lalu hingga empat artikel info. */
export function pickHomeArticles(cards: ArticleCard[]) {
  const event = cards.find((c) => c.isEvent || c.isAward) ?? cards[0];
  const info = cards.filter((c) => c !== event && !c.isEvent && !c.isAward).slice(0, 4);
  return { event, info };
}

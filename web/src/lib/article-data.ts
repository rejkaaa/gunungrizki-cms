import { mediaUrl, type Post } from "@/lib/api";

export type ArticleCard = {
  slug: string;
  title: string;
  excerpt?: string;
  category: string;
  /** Tanggal terformat, mis. "15 November 2026". */
  date?: string;
  iso?: string;
  images: string[];
  isEvent: boolean;
};

/** Kategori CMS yang dianggap event (tidak peka huruf besar/kecil). */
export const EVENT_CATEGORY = "event";

const fmt = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function toArticleCards(posts: readonly Post[] | null | undefined): ArticleCard[] {
  return (posts ?? []).map((p) => {
    const cat = p.category?.name ?? "";
    const catSlug = p.category?.slug ?? cat;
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
      category: cat,
      date: iso ? fmt.format(new Date(`${iso}T00:00:00Z`)) : undefined,
      iso,
      images,
      isEvent: catSlug.toLowerCase().includes(EVENT_CATEGORY),
    };
  });
}

/** Satu event utama (artikel besar) dan hingga empat artikel info. */
export function pickHomeArticles(cards: ArticleCard[]) {
  const event = cards.find((c) => c.isEvent) ?? cards[0];
  const info = cards.filter((c) => c !== event).slice(0, 4);
  return { event, info };
}

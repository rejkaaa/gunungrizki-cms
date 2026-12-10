import type { CSSProperties } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { mediaUrl } from "@/features/media/useMedia";
import type { Post } from "@/features/posts/usePosts";
import type {
  PageBlockProps,
  SectionThemeMode,
} from "@/features/pages/page-layout";
import {
  ArticleFeed,
  type ArticleFeedResult,
} from "@public/components/page-layout/blocks/article-feed/ArticleFeed";
import { ARTICLE_FEED_PAGE_SIZE } from "@public/components/page-layout/blocks/article-feed/constants";

type FeedResponse = {
  data: Post[];
  meta: { total: number; page: number; totalPages: number; limit: number };
};

function formatDate(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function ArticleFeedCanvasPreview({
  props,
  sectionThemeMode,
  sectionBackground,
  sectionColor,
}: {
  props: PageBlockProps;
  sectionThemeMode: SectionThemeMode;
  sectionBackground: string;
  sectionColor: string;
}) {
  const categorySlug =
    typeof props.categorySlug === "string" ? props.categorySlug : "";
  const feed = useQuery({
    queryKey: ["page-builder-article-feed", categorySlug],
    enabled: Boolean(categorySlug),
    staleTime: 60_000,
    queryFn: async () => {
      const response = await api.get<FeedResponse>("/posts/search", {
        params: {
          kategori: categorySlug,
          limit: ARTICLE_FEED_PAGE_SIZE,
          firstPageSize: ARTICLE_FEED_PAGE_SIZE,
        },
      });
      return response.data;
    },
  });
  const title = typeof props.title === "string" ? props.title : "Artikel terbaru";
  const description = typeof props.description === "string" ? props.description : "";
  const followsWebsiteTheme = sectionThemeMode === "auto";
  const publicThemeStyle = {
    "--page-ink": followsWebsiteTheme ? "var(--gr-ink, #1b2a22)" : sectionColor,
    "--page-muted": followsWebsiteTheme
      ? "var(--gr-ink-2, #4a5a50)"
      : `color-mix(in srgb, ${sectionColor} 78%, ${sectionBackground})`,
    "--page-surface": followsWebsiteTheme
      ? "var(--gr-bg, #ffffff)"
      : sectionBackground,
    "--page-surface-raised": followsWebsiteTheme
      ? "var(--gr-bg-2, #f1f4ef)"
      : `color-mix(in srgb, ${sectionBackground} 90%, ${sectionColor})`,
    "--page-line": followsWebsiteTheme
      ? "var(--gr-hair, rgba(27, 42, 34, 0.16))"
      : `color-mix(in srgb, ${sectionColor} 22%, transparent)`,
    "--page-link": "var(--gr-link, #1b2a22)",
    "--font-serif": 'var(--font-archivo, "Archivo", "Helvetica Neue", Arial, sans-serif)',
    fontFamily: 'var(--gr-sans, "Archivo", "Helvetica Neue", Arial, sans-serif)',
    fontWeight: 350,
    lineHeight: 1.6,
  } as CSSProperties;

  if (categorySlug) {
    const result: ArticleFeedResult = feed.isError ? null : feed.data;

    return (
      <div
        className="page-builder-article-feed-preview is-public-renderer-preview"
        role="region"
        aria-label="Pratinjau daftar artikel"
        style={publicThemeStyle}
      >
        <ArticleFeed
          categorySlug={categorySlug}
          title={title}
          description={description}
          result={result}
          basePath="#"
          mediaUrl={mediaUrl}
          preview
        />
      </div>
    );
  }

  return (
    <div className="page-builder-article-feed-preview" aria-label="Pratinjau daftar artikel">
      <header>
        <small>{categorySlug || "Pilih kategori artikel"}</small>
        <strong>{title || "Artikel terbaru"}</strong>
      </header>
      {!categorySlug ? (
        <p>Pilih kategori di panel pengaturan untuk menampilkan artikel terbit.</p>
      ) : feed.isPending ? (
        <p role="status">Loading recent articles…</p>
      ) : feed.isError ? (
        <p role="alert">Artikel tidak dapat dimuat.</p>
      ) : feed.data.data.length === 0 ? (
        <p role="status">No published articles in this category yet.</p>
      ) : (
        <>
          <ul>
            {feed.data.data.slice(0, 4).map((post) => (
              <li key={post.id}>
                <strong>{post.title}</strong>
                <span>
                  {[post.categories?.map((category) => category.name).join(", ") || post.category?.name, formatDate(post.publishedAt)]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

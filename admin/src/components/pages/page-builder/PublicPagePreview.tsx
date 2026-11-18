import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PageLayoutRenderer } from "@public/components/pages/PageLayoutRenderer";
import type { ArticleFeedResult } from "@public/components/pages/ArticleFeed";
import { mediaUrl } from "@/features/media/useMedia";
import type { PageLayoutData } from "@/features/pages/page-layout";
import { pagePdfAssetUrl } from "@/features/pages/usePageAssets";

export function PublicPagePreview({
  layout,
  mobile,
  theme,
}: {
  layout: PageLayoutData;
  mobile: boolean;
  theme: "light" | "dark";
}) {
  const categorySlugs = useMemo(
    () =>
      Array.from(
        new Set(
          layout.sections.flatMap((section) =>
            section.blocks
              .filter((block) => block.component === "article-feed")
              .map((block) =>
                typeof block.props.categorySlug === "string"
                  ? block.props.categorySlug.trim()
                  : "",
              )
              .filter(Boolean),
          ),
        ),
      ),
    [layout],
  );
  const feedQueries = useQueries({
    queries: categorySlugs.map((categorySlug) => ({
      queryKey: ["page-builder-preview-article-feed", categorySlug],
      staleTime: 60_000,
      queryFn: async () => {
        const response = await api.get<Exclude<ArticleFeedResult, null | undefined>>(
          "/posts/search",
          { params: { kategori: categorySlug, firstPageSize: 4 } },
        );
        return response.data;
      },
    })),
  });
  const articleFeeds = Object.fromEntries(
    categorySlugs.map((categorySlug, index) => {
      const query = feedQueries[index];
      return [categorySlug, query.data ?? (query.isError ? null : undefined)];
    }),
  ) as Record<string, ArticleFeedResult>;

  return (
    <div className="page-builder-preview-stage">
      <div
        className={`page-builder-preview-viewport ${mobile ? "is-mobile" : "is-desktop"}`}
        data-theme={theme}
        aria-label={mobile ? "Preview mobile" : "Preview desktop"}
      >
        <div className="page-builder-preview-public-shell">
          <div className="page-builder-preview-content">
            <PageLayoutRenderer
              layout={layout}
              mediaUrl={mediaUrl}
              pdfAssetUrl={pagePdfAssetUrl}
              preview
              articleFeeds={articleFeeds}
            />
          </div>
        </div>
      </div>
      <p className="page-builder-preview-caption">
        {mobile
          ? "Preview publik · viewport 390 px"
          : "Preview publik · viewport desktop 1920 px"}
      </p>
    </div>
  );
}


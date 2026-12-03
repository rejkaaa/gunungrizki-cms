import { useEffect, useMemo, useRef, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { Monitor, Smartphone } from "lucide-react";
import { api } from "@/lib/api";
import { PageLayoutRenderer } from "@public/components/page-layout/PageLayoutRenderer";
import type { ArticleFeedResult } from "@public/components/page-layout/blocks/article-feed/ArticleFeed";
import { ARTICLE_FEED_PAGE_SIZE } from "@public/components/page-layout/blocks/article-feed/constants";
import { mediaUrl } from "@/features/media/useMedia";
import type { PageLayoutEditorData } from "@/features/pages/page-layout";
import { pagePdfAssetUrl } from "@/features/pages/usePageAssets";

export function PublicPagePreview({
  layout,
  mobile,
  theme,
}: {
  layout: PageLayoutEditorData;
  mobile: boolean;
  theme: "light" | "dark";
}) {
  const fitAreaRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 1, height: 0 });

  useEffect(() => {
    const fitArea = fitAreaRef.current;
    const frame = frameRef.current;
    if (!fitArea || !frame) return;

    const measure = () => {
      const availableWidth = fitArea.clientWidth;
      const frameWidth = frame.offsetWidth;
      const frameHeight = frame.offsetHeight;
      if (!availableWidth || !frameWidth || !frameHeight) return;

      const scale = Math.min(1, availableWidth / frameWidth);
      const height = Math.ceil(frameHeight * scale);
      setFit((current) =>
        Math.abs(current.scale - scale) < 0.001 && current.height === height
          ? current
          : { scale, height },
      );
    };

    const observer = new ResizeObserver(measure);
    observer.observe(fitArea);
    observer.observe(frame);
    measure();
    return () => observer.disconnect();
  }, []);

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
          {
            params: {
              kategori: categorySlug,
              page: 1,
              limit: ARTICLE_FEED_PAGE_SIZE,
              firstPageSize: ARTICLE_FEED_PAGE_SIZE,
            },
          },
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
  const frameWidth = mobile ? 406 : 1920;
  const viewportScale = Math.round(fit.scale * 100);

  return (
    <div
      className="page-builder-preview-stage"
      data-ui="builder-preview"
      data-preview-mode={mobile ? "mobile" : "desktop"}
    >
      <div className="page-builder-preview-toolbar">
        <div className="page-builder-preview-heading">
          <span className="page-builder-preview-mode-icon" aria-hidden="true">
            {mobile ? <Smartphone size={17} /> : <Monitor size={17} />}
          </span>
          <div>
            <strong>Pratinjau publik</strong>
            <span>{mobile ? "Mobile" : "Desktop"}</span>
          </div>
        </div>
        <div className="page-builder-preview-metrics" aria-live="polite">
          <span className="page-builder-preview-dimensions">
            {mobile ? "390 x 844 px" : "1920 px"}
          </span>
          <span className="page-builder-preview-scale">
            {viewportScale < 100 ? `Fit ${viewportScale}%` : "100%"}
          </span>
        </div>
      </div>

      <div
        ref={fitAreaRef}
        className="page-builder-preview-fit-area"
        style={fit.height ? { height: `${fit.height}px` } : undefined}
      >
        <div
          ref={frameRef}
          className={`page-builder-preview-device ${mobile ? "is-mobile" : "is-desktop"}`}
          style={{
            marginLeft: `${frameWidth / -2}px`,
            transform: `scale(${fit.scale})`,
          }}
        >
          <div
            className={`page-builder-preview-viewport ${mobile ? "is-mobile" : "is-desktop"}`}
            data-theme={theme}
            role="region"
            aria-label={mobile ? "Preview publik mobile" : "Preview publik desktop"}
            tabIndex={mobile ? 0 : undefined}
          >
            <div className="page-builder-preview-public-shell">
              <div className="page-builder-preview-content">
                <PageLayoutRenderer
                  layout={layout}
                  mediaUrl={mediaUrl}
                  pdfAssetUrl={pagePdfAssetUrl}
                  preview
                  scaleToFit
                  articleFeeds={articleFeeds}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


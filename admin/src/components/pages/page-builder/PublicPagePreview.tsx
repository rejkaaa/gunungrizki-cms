import { PageLayoutRenderer } from "@public/components/pages/PageLayoutRenderer";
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


import type { Media } from "@/features/posts/usePosts";

export const PAGE_BLOCK_TYPES = [
  "heading",
  "text",
  "image",
  "split",
  "cta",
  "gallery",
  "spacer",
  "button",
  "video",
  "pdf-viewer",
  "office-locations",
  "form",
  "line",
  "shape",
  "accordion",
  "feature-card",
  "callout",
  "article-feed",
] as const;

export const ESSENTIAL_BLOCK_TYPES = [
  "text",
  "image",
  "button",
  "video",
  "pdf-viewer",
  "office-locations",
  "form",
  "line",
  "shape",
  "accordion",
  "feature-card",
  "callout",
  "article-feed",
] as const;

const PAGE_GRID_COLUMNS = 24;
const PAGE_GRID_CELL_WIDTH = 64;
const PAGE_GRID_CELL_HEIGHT = 38;
const PAGE_GRID_GAP = 13;
const PAGE_MOBILE_GRID_COLUMNS = 8;

export const PAGE_GRID = {
  columns: PAGE_GRID_COLUMNS,
  mobileColumns: PAGE_MOBILE_GRID_COLUMNS,
  cellWidth: PAGE_GRID_CELL_WIDTH,
  cellHeight: PAGE_GRID_CELL_HEIGHT,
  gap: PAGE_GRID_GAP,
  columnPitch: PAGE_GRID_CELL_WIDTH + PAGE_GRID_GAP,
  rowPitch: PAGE_GRID_CELL_HEIGHT + PAGE_GRID_GAP,
  contentWidth:
    PAGE_GRID_COLUMNS * PAGE_GRID_CELL_WIDTH +
    (PAGE_GRID_COLUMNS - 1) * PAGE_GRID_GAP,
  canvasWidth: PAGE_GRID_COLUMNS * (PAGE_GRID_CELL_WIDTH + PAGE_GRID_GAP),
  artboardWidth: 1920,
  mobileArtboardWidth: 390,
} as const;

export type PageBlockType = (typeof PAGE_BLOCK_TYPES)[number];
export type EssentialBlockType = (typeof ESSENTIAL_BLOCK_TYPES)[number];
export type PageBlockProps = Record<string, unknown> & {
  media?: Media | null;
  mediaItems?: Media[];
};

export type PageBlockPlacement = {
  x: number;
  y: number;
  w: number;
  h: number;
  zIndex: number;
  manualHeight: boolean;
};

export type PageBuilderBlock = {
  id: string;
  component: PageBlockType;
  x: number;
  y: number;
  w: number;
  h: number;
  zIndex: number;
  manualHeight: boolean;
  mobile: PageBlockPlacement;
  props: PageBlockProps;
};

export type PageLayoutMode = "desktop" | "mobile";
export type SectionThemeMode = "auto" | "manual";

export type PageBuilderSection = {
  id: string;
  minRows: number;
  mobileMinRows: number;
  padding: number;
  themeMode: SectionThemeMode;
  backgroundColor: string;
  color: string;
  blocks: PageBuilderBlock[];
};

export type PageLayoutData = {
  version: 2;
  sections: PageBuilderSection[];
};

type LegacyPageLayoutData = {
  version: 1;
  sections: Array<{
    id: string;
    minRows: number;
    padding: number;
    themeMode?: SectionThemeMode;
    backgroundColor: string;
    color: string;
    blocks: Array<Omit<PageBuilderBlock, "mobile" | "zIndex" | "manualHeight"> & {
      mobile?: PageBlockPlacement;
      zIndex?: number;
      manualHeight?: boolean;
    }>;
  }>;
};

export function getSectionThemeMode(section: {
  themeMode?: SectionThemeMode;
  backgroundColor?: string;
  color?: string;
}): SectionThemeMode {
  if (section.themeMode === "auto" || section.themeMode === "manual") {
    return section.themeMode;
  }

  const backgroundColor = section.backgroundColor?.trim().toLowerCase();
  const color = section.color?.trim().toLowerCase();
  return backgroundColor === "#ffffff" && color === "#263238"
    ? "auto"
    : "manual";
}

export function normalizePageLayout(
  input: PageLayoutData | LegacyPageLayoutData | null | undefined,
): PageLayoutData {
  const sections = input?.sections ?? [];

  return {
    version: 2,
    sections: sections.map((section) => {
      const orderedBlocks = section.blocks
        .slice()
        .sort((a, b) => a.y - b.y || a.x - b.x);
      let nextMobileRow = 0;
      const migratedMobileRows = new Map<string, number>();

      for (const block of orderedBlocks) {
        const mobile = "mobile" in block ? block.mobile : undefined;
        const mobileY = mobile?.y ?? nextMobileRow;
        migratedMobileRows.set(block.id, mobileY);
        nextMobileRow = Math.max(mobileY + (mobile?.h ?? block.h), nextMobileRow);
      }

      const blocks = section.blocks.map((block, index) => {
        const width = Math.max(1, Math.min(PAGE_GRID.columns, block.w));
        const height = Math.max(1, block.h);
        const x = Math.max(0, Math.min(PAGE_GRID.columns - width, block.x));
        const mobilePlacement =
          "mobile" in block ? block.mobile ?? undefined : undefined;
        const hasMobilePlacement = mobilePlacement !== undefined;
        const zIndex =
          typeof block.zIndex === "number" ? block.zIndex : index + 1;
        const manualHeight =
          typeof block.manualHeight === "boolean"
            ? block.manualHeight
            : block.props.manualHeight === true;
        const mobileWidth = hasMobilePlacement
          ? Math.max(1, Math.min(PAGE_GRID.mobileColumns, mobilePlacement.w))
          : Math.max(1, Math.min(PAGE_GRID.mobileColumns, width));
        const mobileHeight = hasMobilePlacement
          ? Math.max(1, mobilePlacement.h)
          : height;
        const mobileX = hasMobilePlacement
          ? Math.max(
              0,
              Math.min(PAGE_GRID.mobileColumns - mobileWidth, mobilePlacement.x),
            )
          : 0;
        const mobileY = hasMobilePlacement
          ? Math.max(0, mobilePlacement.y)
          : migratedMobileRows.get(block.id) ?? 0;
        const mobileZIndex = hasMobilePlacement
          ? mobilePlacement.zIndex
          : index + 1;
        return {
          ...block,
          x,
          y: Math.max(0, block.y),
          w: width,
          h: height,
          zIndex,
          manualHeight,
          mobile: {
            x: mobileX,
            y: mobileY,
            w: mobileWidth,
            h: mobileHeight,
            zIndex: mobileZIndex ?? index + 1,
            manualHeight: hasMobilePlacement
              ? mobilePlacement.manualHeight ?? manualHeight
              : manualHeight,
          },
        };
      });

      return {
        ...section,
        themeMode: getSectionThemeMode(section),
        padding:
          typeof section.padding === "number" && Number.isFinite(section.padding)
            ? Math.max(0, section.padding)
            : 13,
        minRows: Math.max(1, section.minRows),
        mobileMinRows: Math.max(
          1,
          "mobileMinRows" in section &&
            typeof section.mobileMinRows === "number"
            ? section.mobileMinRows
            : section.minRows,
        ),
        blocks,
      };
    }),
  };
}

export function createEmptyPageLayout(): PageLayoutData {
  return {
    version: 2,
    sections: [
      {
        id: crypto.randomUUID(),
        minRows: 19,
        mobileMinRows: 19,
        padding: 13,
        themeMode: "auto",
        backgroundColor: "#ffffff",
        color: "#263238",
        blocks: [],
      },
    ],
  };
}

export function getBlockPlacement(
  block: PageBuilderBlock,
  mode: PageLayoutMode,
): PageBlockPlacement {
  if (mode === "mobile") return block.mobile;
  return {
    x: block.x,
    y: block.y,
    w: block.w,
    h: block.h,
    zIndex: block.zIndex,
    manualHeight: block.manualHeight,
  };
}

export function setBlockPlacement(
  block: PageBuilderBlock,
  mode: PageLayoutMode,
  placement: PageBlockPlacement,
): PageBuilderBlock {
  if (mode === "mobile") return { ...block, mobile: placement };
  const { x, y, w, h, zIndex, manualHeight } = placement;
  return { ...block, x, y, w, h, zIndex, manualHeight };
}

export function plainText(html: string) {
  return html
    .replace(/<br\s*\/?\s*>/gi, " ")
    .replace(/<\/(p|h[1-6]|li|blockquote)>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function hasRenderablePageContent(layout: PageLayoutData) {
  return layout.sections.some((section) =>
    section.blocks.some((block) => {
      const props = block.props;
      switch (block.component) {
        case "heading":
          return typeof props.text === "string" && props.text.trim().length > 0;
        case "text":
          return (
            typeof props.html === "string" &&
            (plainText(props.html).length > 0 || /<img\b/i.test(props.html))
          );
        case "image":
          return typeof props.mediaId === "string" && props.mediaId.length > 0;
        case "split":
          return (
            (typeof props.mediaId === "string" && props.mediaId.length > 0) ||
            (typeof props.html === "string" &&
              (plainText(props.html).length > 0 || /<img\b/i.test(props.html)))
          );
        case "cta":
          return (
            typeof props.label === "string" &&
            props.label.trim().length > 0 &&
            typeof props.href === "string" &&
            props.href.trim().length > 0
          );
        case "gallery":
          return Array.isArray(props.mediaIds) && props.mediaIds.length > 0;
        case "button":
          return (
            typeof props.label === "string" &&
            props.label.trim().length > 0 &&
            typeof props.href === "string" &&
            props.href.trim().length > 0
          );
        case "video":
          return (
            typeof props.url === "string" &&
            (props.url.startsWith("https://") || props.url.startsWith("/uploads/"))
          );
        case "pdf-viewer":
          return typeof props.assetId === "string" && props.assetId.length > 0;
        case "office-locations":
          return Array.isArray(props.locations) && props.locations.some((item) => {
            if (!item || typeof item !== "object") return false;
            const office = item as Record<string, unknown>;
            return typeof office.name === "string" && office.name.trim().length > 0 &&
              typeof office.address === "string" && office.address.trim().length > 0;
          });
        case "form":
          return (
            typeof props.actionUrl === "string" &&
            props.actionUrl.trim().length > 0 &&
            Array.isArray(props.fields) &&
            props.fields.length > 0
          );
        case "accordion":
          return (
            Array.isArray(props.items) &&
            props.items.some((item) => {
              if (!item || typeof item !== "object") return false;
              const entry = item as Record<string, unknown>;
              return (
                (typeof entry.question === "string" && entry.question.trim().length > 0) ||
                (typeof entry.answer === "string" && plainText(entry.answer).length > 0)
              );
            })
          );
        case "feature-card":
          return ["badge", "title", "description", "href", "ctaLabel", "mediaId"].some(
            (key) => typeof props[key] === "string" && props[key].trim().length > 0,
          );
        case "callout":
          return ["title", "message", "href", "actionLabel"].some(
            (key) => typeof props[key] === "string" && props[key].trim().length > 0,
          );
        case "article-feed":
          return typeof props.categorySlug === "string" && props.categorySlug.trim().length > 0;
        case "line":
        case "shape":
        case "spacer":
          return false;
      }
    }),
  );
}

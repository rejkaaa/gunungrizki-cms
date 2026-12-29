import type { Media } from "./api";

export type PageBlockType =
  | "heading"
  | "text"
  | "image"
  | "split"
  | "cta"
  | "gallery"
  | "spacer"
  | "button"
  | "video"
  | "pdf-viewer"
  | "office-locations"
  | "form"
  | "line"
  | "shape"
  | "accordion"
  | "feature-card"
  | "callout"
  | "article-feed"
  | "company-history"
  | "vision-mission";

export type PageSectionPadding = 13 | 26 | 39;

export type PageLayoutMedia = Media;

export type PersistedCompanyHistoryEntry = Record<string, unknown> & {
  media?: never;
};

export type PersistedPageBlockProps = Record<string, unknown> & {
  media?: never;
  mediaItems?: never;
  entries?: PersistedCompanyHistoryEntry[];
};

export type HydratedCompanyHistoryEntry = Record<string, unknown> & {
  media?: (Pick<Media, "id" | "storedName"> &
    Partial<Omit<Media, "id" | "storedName">>) | null;
};

export type HydratedPageBlockProps = Record<string, unknown> & {
  media?: Media | null;
  mediaItems?: Media[];
  entries?: HydratedCompanyHistoryEntry[];
};

type PageBlockLayout = {
  id: string;
  component: PageBlockType;
  x: number;
  y: number;
  w: number;
  h: number;
  zIndex: number;
  manualHeight: boolean;
  mobile: {
    x: number;
    y: number;
    w: number;
    h: number;
    zIndex: number;
    manualHeight: boolean;
  };
};

export type PersistedPageBuilderBlock = PageBlockLayout & {
  props: PersistedPageBlockProps;
};

export type HydratedPageBuilderBlock = PageBlockLayout & {
  props: HydratedPageBlockProps;
};

type PageSectionLayout = {
  id: string;
  minRows: number;
  mobileMinRows: number;
  padding: PageSectionPadding;
  themeMode: "auto" | "manual";
  backgroundColor: string;
  color: string;
};

export type PersistedPageBuilderSection = PageSectionLayout & {
  blocks: PersistedPageBuilderBlock[];
};

export type HydratedPageBuilderSection = PageSectionLayout & {
  blocks: HydratedPageBuilderBlock[];
};

/** Canonical v2 JSON accepted and written by the Pages API. */
export type PersistedPageLayoutData = {
  version: 2;
  sections: PersistedPageBuilderSection[];
};

/** Canonical v2 read shape returned by the API with media objects resolved. */
export type HydratedPageLayoutData = {
  version: 2;
  sections: HydratedPageBuilderSection[];
};

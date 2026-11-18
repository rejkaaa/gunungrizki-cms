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
  | "article-feed";

export type PageBlockProps = Record<string, unknown> & {
  media?: Media | null;
  mediaItems?: Media[];
};

export type PageBuilderBlock = {
  id: string;
  component: PageBlockType;
  x: number;
  y: number;
  w: number;
  h: number;
  zIndex?: number;
  manualHeight?: boolean;
  mobile?: {
    x: number;
    y: number;
    w: number;
    h: number;
    zIndex?: number;
    manualHeight?: boolean;
  };
  props: PageBlockProps;
};

export type PageLayoutData = {
  version: 1 | 2;
  sections: {
    id: string;
    minRows: number;
    mobileMinRows?: number;
    padding: number;
    themeMode?: "auto" | "manual";
    backgroundColor: string;
    color: string;
    blocks: PageBuilderBlock[];
  }[];
};


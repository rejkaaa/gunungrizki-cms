import {
  PAGE_GRID,
  getBlockPlacement,
  type ActivePageBlockType,
  type PageBuilderBlock,
  type PageBuilderSection,
  type PageLayoutMode,
} from "@/features/pages/page-layout";
import { TOOL_BY_TYPE } from "./block-utils";

export function defaultSection(id = crypto.randomUUID()): PageBuilderSection {
  return {
    id,
    minRows: 4,
    mobileMinRows: 4,
    padding: 13,
    themeMode: "auto",
    backgroundColor: "#ffffff",
    color: "#263238",
    blocks: [],
  };
}

export function sectionContentRows(
  section: PageBuilderSection,
  mode: PageLayoutMode = "desktop",
) {
  return Math.max(
    1,
    ...section.blocks.map((block) => {
      const placement = getBlockPlacement(block, mode);
      return placement.y + placement.h;
    }),
  );
}

function createBlock(type: ActivePageBlockType): PageBuilderBlock {
  const definition = TOOL_BY_TYPE[type];
  return {
    id: crypto.randomUUID(),
    component: type,
    x: 0,
    y: 0,
    w: definition.width,
    h: definition.height,
    zIndex: 1,
    manualHeight: false,
    mobile: {
      x: 0,
      y: 0,
      w: Math.min(PAGE_GRID.mobileColumns, definition.width),
      h: definition.height,
      zIndex: 1,
      manualHeight: false,
    },
    props: structuredClone(definition.props),
  };
}

export function createBlockForSection(
  type: ActivePageBlockType,
  section: PageBuilderSection,
): PageBuilderBlock {
  const definition = TOOL_BY_TYPE[type];
  const block = createBlock(type);
  const zIndex = section.blocks.length + 1;
  const firstRow = (type === "company-history" || type === "vision-mission") && section.blocks.length === 0;
  return {
    ...block,
    x: 0,
    y: firstRow ? 0 : sectionContentRows(section, "desktop"),
    w: Math.max(1, Math.min(PAGE_GRID.columns, definition.width)),
    zIndex,
    mobile: {
      x: 0,
      y: firstRow ? 0 : sectionContentRows(section, "mobile"),
      w: Math.max(1, Math.min(PAGE_GRID.mobileColumns, definition.width)),
      h: definition.height,
      zIndex,
      manualHeight: block.manualHeight,
    },
  };
}


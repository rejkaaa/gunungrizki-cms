import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { SelectControl } from "@/components/ui/SelectControl";
import {
  ArrowDown, ArrowUp, Monitor, Moon, Plus, Redo2, Save, Settings2, Smartphone, Sun, Trash2, Type, Undo2,
} from "lucide-react";
import { MediaDialog } from "@/components/media/FeaturedImagePicker";
import {
  PAGE_GRID,
  isLegacyPageBlockType,
  type ActivePageBlockType,
  type PageBlockProps,
  type PageBuilderBlock,
  type PageBuilderSection,
  type PageLayoutEditorData,
  type PageLayoutMode,
  getSectionThemeMode,
  getBlockPlacement,
  setBlockPlacement,
} from "@/features/pages/page-layout";
import { TOOL_BY_TYPE } from "./page-builder/block-utils";
import {
  PageButtonInspector,
  PageImageInspector,
  PageTextInspector,
  type ButtonInspectorTab,
  type ImageInspectorTab,
  type TextInspectorTab,
} from "./page-builder/inspectors";
import {
  createBlockForSection,
  defaultSection,
  sectionContentRows,
} from "./page-builder/block-model";
import { LayersPanel } from "./page-builder/LayersPanel";
import { PageSectionGrid } from "./page-builder/PageSectionGrid";
import { PublicPagePreview } from "./page-builder/PublicPagePreview";
import { SectionResizeHandle } from "./page-builder/SectionResizeHandle";
import { SectionSettingsDialog } from "./page-builder/SectionSettingsDialog";
import { BlockLibraryDrawer, buildSectionTemplate, type SectionTemplateId } from "./page-builder/BlockLibraryDrawer";
import { NewBlockInspector } from "./page-builder/new-block-inspector";
import { PagePdfInspector } from "./page-builder/pdf-inspector";
import { ArticleFeedInspector } from "./page-builder/ArticleFeedInspector";
import { RightSidebar } from "./page-builder/RightSidebar";
import { PlacementBoundsContext } from "./page-builder/placement-bounds";
import { MultiSelectPanel } from "./page-builder/MultiSelectPanel";
import { clampGroupDelta, type PositionUpdates } from "./page-builder/selection-math";
import { usePageHistory } from "./page-builder/useHistory";
import { usePageBuilderSession } from "./page-builder/usePageBuilderSession";
import { useCanvasZoom, type CanvasZoomPreset } from "./page-builder/useCanvasZoom";
import { useKeyboardShortcuts } from "./page-builder/useKeyboardShortcuts";
import { mediaUrl } from "@/features/media/useMedia";
import { CompanyHistoryInspector } from "./page-builder/CompanyHistoryInspector";
import { VisionMissionInspector } from "./page-builder/VisionMissionInspector";
import styles from "./page-builder/PageBuilder.module.css";

export function PageBuilder({
  value,
  onChange,
  onSave,
  isSaving = false,
  canSave = true,
}: {
  value: PageLayoutEditorData;
  onChange: (value: PageLayoutEditorData) => void;
  onSave?: () => void;
  isSaving?: boolean;
  canSave?: boolean;
}) {
  const shellRef = useRef<HTMLDivElement>(null);
  const topbarRef = useRef<HTMLDivElement>(null);
  const session = usePageBuilderSession(value);
  const {
    selected,
    extraSelectedIds,
    activeSectionId,
    settingsTarget,
    view,
    toolDialogOpen,
    galleryOpen,
  } = session;
  const history = usePageHistory(value, onChange);
  const {
    applyChange,
    undo,
    redo,
    canUndo,
    canRedo,
    beginTransaction,
    endTransaction,
  } = history;
  const canvasScrollRef = useRef<HTMLDivElement>(null);
  const [previewTheme, setPreviewTheme] = useState<"light" | "dark">("light");
  const [layoutMode, setLayoutMode] = useState<PageLayoutMode>("desktop");
  const { preset: zoomPreset, setPreset: setZoomPreset, zoom: canvasZoom } =
    useCanvasZoom(canvasScrollRef, layoutMode, view === "canvas");
  const [imageInspectorTab, setImageInspectorTab] =
    useState<ImageInspectorTab>("design");
  const [buttonInspectorTab, setButtonInspectorTab] =
    useState<ButtonInspectorTab>("design");
  const [textInspectorTab, setTextInspectorTab] =
    useState<TextInspectorTab>("design");

  useLayoutEffect(() => {
    const shell = shellRef.current;
    const topbar = topbarRef.current;
    if (!shell || !topbar) return;

    const formHeader = shell
      .closest(".page-form-editor")
      ?.querySelector<HTMLElement>(".page-form-topbar");
    const measure = () => {
      shell.style.setProperty(
        "--page-form-topbar-height",
        `${formHeader?.getBoundingClientRect().height ?? 0}px`,
      );
      shell.style.setProperty(
        "--page-builder-topbar-height",
        `${topbar.getBoundingClientRect().height}px`,
      );
    };

    measure();
    const observer = new ResizeObserver(measure);
    if (formHeader) observer.observe(formHeader);
    observer.observe(topbar);
    return () => {
      observer.disconnect();
      shell.style.removeProperty("--page-form-topbar-height");
      shell.style.removeProperty("--page-builder-topbar-height");
    };
  }, []);

  const selectedSection = value.sections.find(
    (section) => section.id === selected?.sectionId,
  );
  const selectedBlock = selectedSection?.blocks.find(
    (block) => block.id === selected?.blockId,
  );
  const selectedIds = selected ? [selected.blockId, ...extraSelectedIds] : [];
  const multiSelected = selectedIds.length > 1;
  const settingsSection = value.sections.find(
    (section) => section.id === settingsTarget?.sectionId,
  );
  const settingsBlock = settingsTarget?.blockId
    ? settingsSection?.blocks.find(
        (block) => block.id === settingsTarget.blockId,
      )
    : undefined;

  const updateSection = useCallback(
    (
      sectionId: string,
      updater: (section: PageBuilderSection) => PageBuilderSection,
      mode: "instant" | "debounced" = "debounced",
    ) => {
      applyChange({
        ...value,
        sections: value.sections.map((section) =>
          section.id === sectionId ? updater(section) : section,
        ),
      }, mode);
    },
    [applyChange, value],
  );

  const updateBlocks = useCallback(
    (sectionId: string, blocks: PageBuilderBlock[]) => {
      updateSection(sectionId, (section) => ({ ...section, blocks }));
    },
    [updateSection],
  );

  const addSection = () => {
    const section = defaultSection();
    applyChange({ ...value, sections: [...value.sections, section] }, "instant");
    session.openSectionSettings(section.id);
  };

  const openTools = (sectionId?: string) => {
    session.openLibrary(sectionId);
  };

  const addBlock = (type: ActivePageBlockType) => {
    const needsSettings = ["image", "button", "video", "form", "accordion", "feature-card", "callout", "pdf-viewer", "office-locations", "company-history", "vision-mission"].includes(type);
    const section =
      value.sections.find((item) => item.id === activeSectionId) ??
      value.sections.find((item) => item.id === selected?.sectionId) ??
      value.sections.at(-1);
    if (!section) {
      const nextSection = defaultSection();
      const block = createBlockForSection(type, nextSection);
      nextSection.blocks = [block];
      applyChange({ ...value, sections: [...value.sections, nextSection] }, "instant");
      session.selectBlock(nextSection.id, block.id);
      session.closeLibrary();
      if (needsSettings) {
        setImageInspectorTab("design");
        setButtonInspectorTab("design");
      }
      return;
    }

    const block = createBlockForSection(type, section);
      updateSection(section.id, (current) => ({
      ...current,
      blocks: [...current.blocks, block],
      }), "instant");
    session.selectBlock(section.id, block.id);
    session.closeLibrary();
    if (needsSettings) {
      setImageInspectorTab("design");
      setButtonInspectorTab("design");
    }
  };

  const addTemplate = (templateId: SectionTemplateId) => {
    const section = buildSectionTemplate(templateId, defaultSection, createBlockForSection);
    applyChange({ ...value, sections: [...value.sections, section] }, "instant");
    const firstBlock = templateId === "history" ? section.blocks[0] : undefined;
    if (firstBlock) session.selectBlock(section.id, firstBlock.id);
    else session.openSectionSettings(section.id);
    session.closeLibrary();
  };

  const updateBlockProps = (
    sectionId: string,
    blockId: string,
    props: PageBlockProps,
  ) => {
    const cleanProps = Object.fromEntries(
      Object.entries(props).filter(([key]) => !key.startsWith("__")),
    ) as PageBlockProps;
    updateSection(sectionId, (section) => ({
      ...section,
      blocks: section.blocks.map((block) =>
        block.id === blockId
          ? {
              ...block,
              props: cleanProps,
              ...(typeof cleanProps.manualHeight === "boolean"
                ? {
                    manualHeight: cleanProps.manualHeight,
                    mobile: {
                      ...block.mobile,
                      manualHeight: cleanProps.manualHeight,
                    },
                  }
                : {}),
            }
          : block,
      ),
    }));
  };

  const updateSelectedProps = (partial: PageBlockProps) => {
    if (!selected || !selectedBlock) return;
    updateBlockProps(selected.sectionId, selected.blockId, {
      ...selectedBlock.props,
      ...partial,
    });
  };

  const removeBlock = (sectionId: string, blockId: string) => {
    updateSection(sectionId, (section) => ({
      ...section,
      blocks: section.blocks.filter((block) => block.id !== blockId),
    }), "instant");
  };

  const duplicateBlock = (sectionId: string, blockId: string) => {
    const section = value.sections.find((item) => item.id === sectionId);
    const original = section?.blocks.find((item) => item.id === blockId);
    if (!section || !original || isLegacyPageBlockType(original.component)) return;
    const duplicateId = crypto.randomUUID();
    const duplicate: PageBuilderBlock = {
      ...original,
      id: duplicateId,
      x: Math.min(PAGE_GRID.columns - original.w, original.x + 1),
      y: original.y + 1,
      zIndex: Math.max(...section.blocks.map((block) => block.zIndex), 0) + 1,
      mobile: {
        ...original.mobile,
        x: Math.min(
          PAGE_GRID.mobileColumns - original.mobile.w,
          original.mobile.x + 1,
        ),
        y: original.mobile.y + 1,
        zIndex:
          Math.max(...section.blocks.map((block) => block.mobile.zIndex), 0) +
          1,
      },
      props: structuredClone(original.props),
    };
    updateSection(sectionId, (current) => ({
      ...current,
      blocks: [...current.blocks, duplicate],
    }), "instant");
    session.selectBlock(sectionId, duplicateId);
  };

  const changeBlockLayer = (
    sectionId: string,
    blockId: string,
    direction: -1 | 1,
  ) => {
    updateSection(sectionId, (section) => {
      const ordered = section.blocks.slice().sort((a, b) => {
        const aLayer = layoutMode === "mobile" ? a.mobile.zIndex : a.zIndex;
        const bLayer = layoutMode === "mobile" ? b.mobile.zIndex : b.zIndex;
        return aLayer - bLayer;
      });
      const index = ordered.findIndex((block) => block.id === blockId);
      const destination = index + direction;
      if (index < 0 || destination < 0 || destination >= ordered.length) {
        return section;
      }
      [ordered[index], ordered[destination]] = [
        ordered[destination],
        ordered[index],
      ];
      const layerById = new Map(
        ordered.map((block, rank) => [block.id, rank + 1]),
      );
      return {
        ...section,
        blocks: section.blocks.map((block) => {
          const zIndex = layerById.get(block.id) ?? block.zIndex;
          return layoutMode === "mobile"
            ? { ...block, mobile: { ...block.mobile, zIndex } }
            : { ...block, zIndex };
        }),
      };
    }, "instant");
  };

  const removeSection = (sectionId: string) => {
    if (!window.confirm("Hapus section ini beserta seluruh blok di dalamnya?"))
      return;
    applyChange({
      ...value,
      sections: value.sections.filter((section) => section.id !== sectionId),
    }, "instant");
  };

  const moveSection = (sectionId: string, direction: -1 | 1) => {
    const index = value.sections.findIndex(
      (section) => section.id === sectionId,
    );
    const nextIndex = index + direction;
    if (index < 0 || nextIndex < 0 || nextIndex >= value.sections.length)
      return;
    const sections = value.sections.slice();
    [sections[index], sections[nextIndex]] = [
      sections[nextIndex],
      sections[index],
    ];
    applyChange({ ...value, sections }, "instant");
  };

  const changeSectionRows = (sectionId: string, rows: number) => {
    const section = value.sections.find((item) => item.id === sectionId);
    const nextRows = Math.max(
      1,
      rows,
      section ? sectionContentRows(section, layoutMode) : 1,
    );
    updateSection(sectionId, (current) => ({
      ...current,
      ...(layoutMode === "mobile"
        ? { mobileMinRows: nextRows }
        : { minRows: nextRows }),
    }));
  };

  const openSettings = (sectionId: string, blockId: string | null = null) => {
    if (blockId) session.selectBlock(sectionId, blockId);
    else session.openSectionSettings(sectionId);
    setImageInspectorTab("design");
    setButtonInspectorTab("design");
    setTextInspectorTab("design");
  };

  const setSectionStyle = (patch: Partial<PageBuilderSection>) => {
    if (!settingsTarget) return;
    updateSection(settingsTarget.sectionId, (section) => ({
      ...section,
      ...patch,
    }));
  };

  const onBlockPropsChange = (partial: PageBlockProps) => {
    if (!settingsTarget || !settingsBlock) return;
    updateBlockProps(settingsTarget.sectionId, settingsBlock.id, { ...settingsBlock.props, ...partial });
  };

  const onPlacementChange = (placement: { x: number; y: number; w: number; h: number }) => {
    if (!settingsTarget || !settingsBlock) return;
    const columns = layoutMode === "mobile" ? PAGE_GRID.mobileColumns : PAGE_GRID.columns;
    const next = {
      ...placement,
      w: Math.max(1, Math.min(columns, Math.round(placement.w))),
      h: Math.max(1, Math.min(200, Math.round(placement.h))),
      zIndex: getBlockPlacement(settingsBlock, layoutMode).zIndex,
      manualHeight: getBlockPlacement(settingsBlock, layoutMode).manualHeight,
    };
    updateSection(settingsTarget.sectionId, (section) => ({
      ...section,
      blocks: section.blocks.map((block) => block.id === settingsBlock.id
        ? setBlockPlacement(block, layoutMode, {
            ...next,
            x: Math.max(0, Math.min(columns - next.w, Math.round(placement.x))),
            y: Math.max(0, Math.min(500 - next.h, Math.round(placement.y))),
          })
        : block),
    }), "debounced");
  };

  const nudgeSelected = (dx: -1 | 0 | 1, dy: -1 | 0 | 1) => {
    if (!selected || !selectedBlock) return;
    const columns = layoutMode === "mobile" ? PAGE_GRID.mobileColumns : PAGE_GRID.columns;
    const movable = (selectedSection?.blocks ?? []).filter(
      (block) => selectedIds.includes(block.id) && block.props.pinned !== true,
    );
    if (movable.length === 0) return;
    const delta = clampGroupDelta(
      movable.map((block) => getBlockPlacement(block, layoutMode)),
      dx,
      dy,
      columns,
    );
    if (delta.dx === 0 && delta.dy === 0) return;
    updateSection(selected.sectionId, (section) => ({
      ...section,
      blocks: section.blocks.map((block) => {
        if (!movable.some((item) => item.id === block.id)) return block;
        const placement = getBlockPlacement(block, layoutMode);
        return setBlockPlacement(block, layoutMode, {
          ...placement,
          x: placement.x + delta.dx,
          y: placement.y + delta.dy,
        });
      }),
    }), "instant");
  };

  const applyGroupPositions = (updates: PositionUpdates) => {
    if (!selected) return;
    updateSection(selected.sectionId, (section) => ({
      ...section,
      blocks: section.blocks.map((block) => {
        const change = updates[block.id];
        if (!change) return block;
        const placement = getBlockPlacement(block, layoutMode);
        return setBlockPlacement(block, layoutMode, {
          ...placement,
          x: change.x ?? placement.x,
          y: change.y ?? placement.y,
        });
      }),
    }), "instant");
  };

  const escapeEditor = () => {
    session.escape();
  };

  const showSectionSettings = (sectionId: string) => {
    session.showSectionSettings(sectionId);
  };

  const deleteSelected = () => {
    if (!selected) return;
    if (!multiSelected) {
      removeBlock(selected.sectionId, selected.blockId);
      return;
    }
    updateSection(selected.sectionId, (section) => ({
      ...section,
      blocks: section.blocks.filter((block) => !selectedIds.includes(block.id)),
    }), "instant");
  };

  const duplicateSelected = () => {
    if (!selected) return;
    if (!multiSelected) {
      duplicateBlock(selected.sectionId, selected.blockId);
      return;
    }
    const section = value.sections.find((item) => item.id === selected.sectionId);
    if (!section) return;
    const originals = section.blocks.filter(
      (block) => selectedIds.includes(block.id) && !isLegacyPageBlockType(block.component),
    );
    if (originals.length === 0) return;
    let layer = Math.max(...section.blocks.map((block) => block.zIndex), 0);
    let mobileLayer = Math.max(...section.blocks.map((block) => block.mobile.zIndex), 0);
    const copies = originals.map((original): PageBuilderBlock => ({
      ...original,
      id: crypto.randomUUID(),
      x: Math.min(PAGE_GRID.columns - original.w, original.x + 1),
      y: original.y + 1,
      zIndex: ++layer,
      mobile: {
        ...original.mobile,
        x: Math.min(PAGE_GRID.mobileColumns - original.mobile.w, original.mobile.x + 1),
        y: original.mobile.y + 1,
        zIndex: ++mobileLayer,
      },
      props: structuredClone(original.props),
    }));
    updateSection(selected.sectionId, (current) => ({
      ...current,
      blocks: [...current.blocks, ...copies],
    }), "instant");
    session.selectBlocks(selected.sectionId, copies.map((copy) => copy.id));
  };

  const selectAllInActiveSection = () => {
    const section = value.sections.find((item) => item.id === (selected?.sectionId ?? activeSectionId));
    if (!section || section.blocks.length === 0) return;
    session.selectBlocks(section.id, section.blocks.map((block) => block.id));
  };

  useKeyboardShortcuts({
    enabled: view === "canvas",
    onUndo: history.undo,
    onRedo: history.redo,
    onDelete: deleteSelected,
    onEscape: escapeEditor,
    onDuplicate: duplicateSelected,
    onNudge: nudgeSelected,
    onSelectAll: selectAllInActiveSection,
  });

  const settingsTitle = settingsBlock
    ? `${TOOL_BY_TYPE[settingsBlock.component].label} settings`
    : "Section settings";

  const placementRows =
    (layoutMode === "mobile" ? settingsSection?.mobileMinRows : settingsSection?.minRows) ?? null;

  return (
    <PlacementBoundsContext.Provider value={{ rows: placementRows }}>
    <div ref={shellRef} className={`page-builder-shell ${styles.builder}`}>
      <div ref={topbarRef} className="page-builder-topbar">
        <div className="page-builder-topbar-actions">
          {view === "canvas" && (
            <button
              type="button"
              onClick={addSection}
              className="page-builder-toolbar-button"
            >
              <Plus size={15} /> New section
            </button>
          )}
          {view === "canvas" && (
            <>
              <button type="button" className="page-builder-toolbar-button" onClick={() => openTools()}>
                <Plus size={15} /> Add
              </button>
              <div className="page-builder-history-controls" role="group" aria-label="Change history">
                <button type="button" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!canUndo} onClick={undo}><Undo2 size={15} /></button>
                <button type="button" aria-label="Redo" title="Redo (Ctrl+Y)" disabled={!canRedo} onClick={redo}><Redo2 size={15} /></button>
              </div>
            </>
          )}
          <div
            className="page-builder-view-switch"
            role="group"
            aria-label="Editor and preview modes"
          >
            <button
              type="button"
              aria-pressed={view === "canvas"}
              onClick={() => session.enterView("canvas")}
            >
              <Type size={14} /> Canvas
            </button>
            <button
              type="button"
              aria-pressed={view === "desktop-preview"}
              onClick={() => session.enterView("desktop-preview")}
            >
              <Monitor size={14} /> Desktop
            </button>
            <button
              type="button"
              aria-pressed={view === "mobile-preview"}
              onClick={() => session.enterView("mobile-preview")}
            >
              <Smartphone size={14} /> Mobile
            </button>
          </div>
          {view !== "canvas" && (
            <div
              className="page-builder-view-switch page-builder-theme-switch"
              role="group"
            aria-label="Public preview theme"
            >
              <button
                type="button"
                aria-label="Light theme preview"
                title="Light theme preview"
                aria-pressed={previewTheme === "light"}
                onClick={() => setPreviewTheme("light")}
              >
                <Sun size={14} /> Light
              </button>
              <button
                type="button"
                aria-label="Dark theme preview"
                title="Dark theme preview"
                aria-pressed={previewTheme === "dark"}
                onClick={() => setPreviewTheme("dark")}
              >
                <Moon size={14} /> Dark
              </button>
            </div>
          )}
          {view === "canvas" && (
            <div
              className="page-builder-view-switch page-builder-layout-switch"
              role="group"
              aria-label="Select canvas layout"
            >
              <button
                type="button"
                aria-pressed={layoutMode === "desktop"}
                onClick={() => setLayoutMode("desktop")}
              >
                <Monitor size={14} /> Edit desktop
              </button>
              <button
                type="button"
                aria-pressed={layoutMode === "mobile"}
                onClick={() => setLayoutMode("mobile")}
              >
                <Smartphone size={14} /> Edit mobile
              </button>
            </div>
          )}
          {view === "canvas" && (
            <label className="page-builder-zoom-control">
              <span>Zoom</span>
              <SelectControl value={zoomPreset} onChange={(event) => setZoomPreset(event.target.value as CanvasZoomPreset)} aria-label="Canvas zoom">
                <option value="fit">Fit</option>
                <option value="100">100%</option>
                <option value="75">75%</option>
                <option value="50">50%</option>
              </SelectControl>
            </label>
          )}
          {onSave && (
            <button
              type="button"
              onClick={onSave}
              disabled={isSaving || !canSave}
              className="page-builder-toolbar-button page-builder-save-button"
              title="Save without leaving Page Builder"
            >
              <Save size={15} />
              {isSaving ? "Saving..." : "Save"}
            </button>
          )}
        </div>
      </div>

      <main className="page-builder-workspace">
        {view === "canvas" && (
          <LayersPanel
            sections={value.sections}
            activeSectionId={activeSectionId}
            selected={selected}
            onSelectSection={(sectionId) => {
              showSectionSettings(sectionId);
              document.querySelector(`[data-builder-section="${sectionId}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" });
            }}
            onSelectBlock={(sectionId, blockId) => {
              session.selectBlock(sectionId, blockId);
              document.querySelector(`[data-builder-section="${sectionId}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
            }}
            onMoveSection={moveSection}
            onAddSection={addSection}
          />
        )}
        {view === "canvas" ? (
          <div
            ref={canvasScrollRef}
            className="page-builder-canvas-scroll"
            onPointerDown={(event) => {
              const target = event.target as HTMLElement;
              if (
                target.closest(
                  "[data-builder-block], .page-builder-section-tools, .page-builder-section-resize, button, input, textarea, select, a, [contenteditable='true']",
                )
              ) {
                return;
              }

              const section = target.closest<HTMLElement>("[data-builder-section]");
              const sectionId = section?.dataset.builderSection;
              session.blankCanvasClick(sectionId ?? null);
            }}
          >
            <div
              className={`page-builder-canvas ${layoutMode === "mobile" ? "is-mobile-layout" : ""}`}
              style={{ zoom: canvasZoom }}
            >
              {value.sections.map((section, index) =>
                (() => {
                  const rowCount = Math.max(
                    layoutMode === "mobile"
                      ? section.mobileMinRows
                      : section.minRows,
                    sectionContentRows(section, layoutMode),
                  );
                  const artboardWidth =
                    layoutMode === "mobile"
                      ? PAGE_GRID.mobileArtboardWidth
                      : PAGE_GRID.artboardWidth;
                  return (
                    <section
                      key={section.id}
                      className={`page-builder-section ${layoutMode === "mobile" ? "is-mobile-layout" : ""} ${activeSectionId === section.id ? "is-active" : ""}`}
                      data-builder-section={section.id}
                      tabIndex={0}
                      aria-label={`Section ${index + 1}`}
                      style={{
                        width: `${artboardWidth}px`,
                        minHeight: `${rowCount * PAGE_GRID.rowPitch + 2 * (section.padding ?? 13)}px`,
                        padding: `${section.padding ?? 13}px`,
                        backgroundColor:
                          getSectionThemeMode(section) === "auto"
                            ? "var(--rz-bg, #ffffff)"
                            : section.backgroundColor ?? "#ffffff",
                        color:
                          getSectionThemeMode(section) === "auto"
                            ? "var(--rz-ink, #263238)"
                            : section.color ?? "#263238",
                      }}
                      onMouseEnter={() => session.setActiveSection(section.id)}
                      onClick={() => session.setActiveSection(section.id)}
                      onFocus={() => session.setActiveSection(section.id)}
                    >
                      <div className="page-builder-section-tools">
                        <span className="page-builder-layer-label">
                          Section {index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => openTools(section.id)}
                        >
                          <Plus size={14} /> Add block
                        </button>
                        <button
                          type="button"
                          aria-label="Section settings"
                          onClick={() => openSettings(section.id)}
                        >
                          <Settings2 size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label="Move section up"
                          disabled={index === 0}
                          onClick={() => moveSection(section.id, -1)}
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label="Move section down"
                          disabled={index === value.sections.length - 1}
                          onClick={() => moveSection(section.id, 1)}
                        >
                          <ArrowDown size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label="Delete section"
                          onClick={() => removeSection(section.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <PageSectionGrid
                        section={section}
                        mode={layoutMode}
                        zoom={canvasZoom}
                        selectedBlockId={
                          selected?.sectionId === section.id
                            ? selected.blockId
                            : null
                        }
                        selectedBlockIds={
                          selected?.sectionId === section.id ? selectedIds : []
                        }
                        onSelectBlock={(blockId, additive) => {
                          if (additive) session.toggleBlock(section.id, blockId);
                          else session.selectBlock(section.id, blockId);
                        }}
                        onSelectBlocks={(blockIds) =>
                          session.selectBlocks(section.id, blockIds)
                        }
                        onChangeBlock={(blockId, props) =>
                          updateBlockProps(section.id, blockId, props)
                        }
                        onDeleteBlock={(blockId) =>
                          removeBlock(section.id, blockId)
                        }
                        onDuplicateBlock={(blockId) =>
                          duplicateBlock(section.id, blockId)
                        }
                        onLayerChange={(blockId, direction) =>
                          changeBlockLayer(section.id, blockId, direction)
                        }
                        onOpenSettings={(blockId) =>
                          openSettings(section.id, blockId)
                        }
                        onWrite={() => session.targetSection(section.id)}
                        onBlocksChange={updateBlocks}
                        onInteractionStart={beginTransaction}
                        onInteractionEnd={endTransaction}
                      />
                      <SectionResizeHandle
                        rows={rowCount}
                        onInteractionStart={beginTransaction}
                        onInteractionEnd={endTransaction}
                        onRowsChange={(rows) =>
                          changeSectionRows(section.id, rows)
                        }
                      />
                    </section>
                  );
                })(),
              )}
              {!value.sections.length && (
                <div className="page-builder-empty-state">
                  <p>Start building your page with the first section.</p>
                  <button
                    type="button"
                    onClick={addSection}
                    className="page-builder-toolbar-button"
                  >
                    <Plus size={15} /> Create section
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <PublicPagePreview
            layout={value}
            mobile={view === "mobile-preview"}
            theme={previewTheme}
          />
        )}

        {view === "canvas" && (
          <div className="page-builder-floating-tools">
            <button
              type="button"
              className="page-builder-floating-primary"
              onClick={() => openTools()}
            >
              <Plus size={17} /> Add block
            </button>
            <button
              type="button"
              className="page-builder-floating-icon"
              aria-label="Selected section settings"
              disabled={!activeSectionId}
              onClick={() => activeSectionId && openSettings(activeSectionId)}
            >
              <Settings2 size={17} />
            </button>
          </div>
        )}

        {view === "canvas" && toolDialogOpen && (
          <BlockLibraryDrawer
            onClose={session.closeLibrary}
            onAddBlock={addBlock}
            onAddTemplate={addTemplate}
          />
        )}

        {view === "canvas" && multiSelected && selected && selectedSection && (
          <RightSidebar
            title={`${selectedIds.length} blocks selected`}
            onClose={session.escape}
          >
            <MultiSelectPanel
              boxes={selectedSection.blocks
                .filter((block) => selectedIds.includes(block.id))
                .map((block) => ({ id: block.id, ...getBlockPlacement(block, layoutMode) }))}
              columns={layoutMode === "mobile" ? PAGE_GRID.mobileColumns : PAGE_GRID.columns}
              onApply={applyGroupPositions}
              onDuplicate={duplicateSelected}
              onDelete={deleteSelected}
            />
          </RightSidebar>
        )}

        {view === "canvas" && !multiSelected && settingsTarget && settingsSection && settingsBlock?.component === "image" && (
          <RightSidebar title="Image settings" onClose={() => showSectionSettings(settingsTarget.sectionId)} block={settingsBlock} layoutMode={layoutMode} onPlacementChange={onPlacementChange} onPropsChange={onBlockPropsChange}>
            <PageImageInspector
              block={settingsBlock}
              activeTab={imageInspectorTab}
              onTabChange={setImageInspectorTab}
              onPropsChange={(partial) => updateBlockProps(settingsTarget.sectionId, settingsBlock.id, { ...settingsBlock.props, ...partial })}
              onOpenMedia={session.openGallery}
              onDelete={() => removeBlock(settingsTarget.sectionId, settingsBlock.id)}
              onClose={() => showSectionSettings(settingsTarget.sectionId)}
            />
          </RightSidebar>
        )}

        {view === "canvas" && settingsTarget && settingsSection && settingsBlock?.component === "button" && (
          <RightSidebar title="Button settings" onClose={() => showSectionSettings(settingsTarget.sectionId)} block={settingsBlock} layoutMode={layoutMode} onPlacementChange={onPlacementChange} onPropsChange={onBlockPropsChange}>
            <PageButtonInspector
              block={settingsBlock}
              activeTab={buttonInspectorTab}
              onTabChange={setButtonInspectorTab}
              onPropsChange={(partial) => updateBlockProps(settingsTarget.sectionId, settingsBlock.id, { ...settingsBlock.props, ...partial })}
              onDelete={() => removeBlock(settingsTarget.sectionId, settingsBlock.id)}
              onClose={() => showSectionSettings(settingsTarget.sectionId)}
            />
          </RightSidebar>
        )}

        {view === "canvas" && settingsTarget && settingsSection && settingsBlock?.component === "text" && (
          <RightSidebar title="Text settings" onClose={() => showSectionSettings(settingsTarget.sectionId)} block={settingsBlock} layoutMode={layoutMode} onPlacementChange={onPlacementChange} onPropsChange={onBlockPropsChange}>
            <PageTextInspector
              block={settingsBlock}
              activeTab={textInspectorTab}
              onTabChange={setTextInspectorTab}
              onPropsChange={(partial) => updateBlockProps(settingsTarget.sectionId, settingsBlock.id, { ...settingsBlock.props, ...partial })}
              onClose={() => showSectionSettings(settingsTarget.sectionId)}
            />
          </RightSidebar>
        )}

        {view === "canvas" && settingsTarget && settingsSection && settingsBlock?.component === "pdf-viewer" && (
          <RightSidebar
            title="PDF settings"
            onClose={() => showSectionSettings(settingsTarget.sectionId)}
            block={settingsBlock}
            layoutMode={layoutMode}
            onPlacementChange={onPlacementChange} onPropsChange={onBlockPropsChange}
          >
            <PagePdfInspector
              block={settingsBlock}
              onPropsChange={(partial) =>
                updateBlockProps(settingsTarget.sectionId, settingsBlock.id, {
                  ...settingsBlock.props,
                  ...partial,
                })
              }
            />
          </RightSidebar>
        )}

        {view === "canvas" && settingsTarget && settingsSection && settingsBlock?.component === "article-feed" && (
          <RightSidebar
            title="Article feed settings"
            onClose={() => showSectionSettings(settingsTarget.sectionId)}
            block={settingsBlock}
            layoutMode={layoutMode}
            onPlacementChange={onPlacementChange} onPropsChange={onBlockPropsChange}
          >
            <ArticleFeedInspector
              block={settingsBlock}
              onPropsChange={(partial) =>
                updateBlockProps(settingsTarget.sectionId, settingsBlock.id, {
                  ...settingsBlock.props,
                  ...partial,
                })
              }
              onDelete={() => removeBlock(settingsTarget.sectionId, settingsBlock.id)}
            />
          </RightSidebar>
        )}

        {view === "canvas" && settingsTarget && settingsSection && settingsBlock?.component === "company-history" && (
          <RightSidebar
            title="Company history settings"
            onClose={() => showSectionSettings(settingsTarget.sectionId)}
            block={settingsBlock}
            layoutMode={layoutMode}
            onPlacementChange={onPlacementChange} onPropsChange={onBlockPropsChange}
          >
            <div className="page-builder-settings-content">
              <div className="page-builder-settings-fields">
                <CompanyHistoryInspector
                  props={settingsBlock.props}
                  mediaUrl={mediaUrl}
                  onPropsChange={(partial) =>
                    updateBlockProps(settingsTarget.sectionId, settingsBlock.id, {
                      ...settingsBlock.props,
                      ...partial,
                    })
                  }
                />
              </div>
              <footer className="page-builder-dialog-footer">
                <button
                  type="button"
                  className="page-builder-delete-button"
                  onClick={() => removeBlock(settingsTarget.sectionId, settingsBlock.id)}
                >
                  <Trash2 size={14} /> Hapus blok
                </button>
              </footer>
            </div>
          </RightSidebar>
        )}

        {view === "canvas" && settingsTarget && settingsSection && settingsBlock?.component === "vision-mission" && (
          <RightSidebar
            title="Vision & mission settings"
            onClose={() => showSectionSettings(settingsTarget.sectionId)}
            block={settingsBlock}
            layoutMode={layoutMode}
            onPlacementChange={onPlacementChange} onPropsChange={onBlockPropsChange}
          >
            <div className="page-builder-settings-content">
              <div className="page-builder-settings-fields">
                <VisionMissionInspector
                  props={settingsBlock.props}
                  mediaUrl={mediaUrl}
                  onPropsChange={(partial) =>
                    updateBlockProps(settingsTarget.sectionId, settingsBlock.id, {
                      ...settingsBlock.props,
                      ...partial,
                    })
                  }
                />
              </div>
              <footer className="page-builder-dialog-footer">
                <button
                  type="button"
                  className="page-builder-delete-button"
                  onClick={() => removeBlock(settingsTarget.sectionId, settingsBlock.id)}
                >
                  <Trash2 size={14} /> Hapus blok
                </button>
              </footer>
            </div>
          </RightSidebar>
        )}

        {view === "canvas" && settingsTarget && settingsSection && settingsBlock && ["accordion", "feature-card", "callout", "office-locations"].includes(settingsBlock.component) && (
          <NewBlockInspector
            block={settingsBlock}
            onPropsChange={(partial) => updateBlockProps(settingsTarget.sectionId, settingsBlock.id, { ...settingsBlock.props, ...partial })}
            onDelete={() => removeBlock(settingsTarget.sectionId, settingsBlock.id)}
            onClose={() => showSectionSettings(settingsTarget.sectionId)}
            onOpenMedia={session.openGallery}
            onPlacementChange={onPlacementChange}
            layoutMode={layoutMode}
          />
        )}

        {view === "canvas" && !multiSelected && settingsTarget && settingsSection && (!settingsBlock || !["image", "button", "text", "accordion", "feature-card", "callout", "article-feed", "pdf-viewer", "office-locations", "company-history", "vision-mission"].includes(settingsBlock.component)) && (
          <SectionSettingsDialog
            settingsSection={settingsSection}
            settingsBlock={settingsBlock}
            settingsTitle={settingsTitle}
            layoutMode={layoutMode}
            updateSelectedProps={updateSelectedProps}
            changeSectionRows={changeSectionRows}
            setSectionStyle={setSectionStyle}
            removeBlock={removeBlock}
            settingsTargetSectionId={settingsTarget.sectionId}
            galleryOpen={galleryOpen}
            setGalleryOpen={(open) => open ? session.openGallery() : session.closeGallery()}
            onPlacementChange={onPlacementChange}
            onClose={() => showSectionSettings(settingsTarget.sectionId)}
          />
        )}

        {view === "canvas" && galleryOpen && settingsTarget && settingsBlock && ["image", "feature-card"].includes(settingsBlock.component) && (
          <MediaDialog
            multi={false}
            onClose={session.closeGallery}
            onSelect={(media) => {
              updateBlockProps(settingsTarget.sectionId, settingsBlock.id, {
                ...settingsBlock.props,
                mediaId: media.id,
                media,
                alt: media.alt ?? "",
              });
              session.closeGallery();
            }}
            onSelectMulti={session.closeGallery}
          />
        )}
      </main>
    </div>
    </PlacementBoundsContext.Provider>
  );
}

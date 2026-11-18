import { useCallback, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowDown, ArrowUp, Monitor, Moon, Plus, Redo2, Save, Settings2, Smartphone, Sun, Trash2, Type, Undo2,
} from "lucide-react";
import { MediaDialog } from "@/components/media/FeaturedImagePicker";
import {
  PAGE_GRID,
  type PageBlockProps,
  type PageBlockType,
  type PageBuilderBlock,
  type PageBuilderSection,
  type PageLayoutData,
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
import { PageSectionGrid } from "./page-builder/PageSectionGrid";
import { PublicPagePreview } from "./page-builder/PublicPagePreview";
import { SectionResizeHandle } from "./page-builder/SectionResizeHandle";
import { SectionSettingsDialog } from "./page-builder/SectionSettingsDialog";
import { BlockLibraryDrawer, buildSectionTemplate, type SectionTemplateId } from "./page-builder/BlockLibraryDrawer";
import { NewBlockInspector } from "./page-builder/new-block-inspector";
import { PagePdfInspector } from "./page-builder/pdf-inspector";
import { ArticleFeedInspector } from "./page-builder/ArticleFeedInspector";
import { RightSidebar } from "./page-builder/RightSidebar";
import { usePageHistory } from "./page-builder/useHistory";
import { useCanvasZoom, type CanvasZoomPreset } from "./page-builder/useCanvasZoom";
import { useKeyboardShortcuts } from "./page-builder/useKeyboardShortcuts";
import styles from "./page-builder/PageBuilder.module.css";

export function PageBuilder({
  value,
  onChange,
  onSave,
  isSaving = false,
  canSave = true,
}: {
  value: PageLayoutData;
  onChange: (value: PageLayoutData) => void;
  onSave?: () => void;
  isSaving?: boolean;
  canSave?: boolean;
}) {
  const shellRef = useRef<HTMLDivElement>(null);
  const topbarRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<{
    sectionId: string;
    blockId: string;
  } | null>(null);
  const [activeSectionId, setActiveSectionId] = useState<string | null>(
    value.sections[0]?.id ?? null,
  );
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
  const [view, setView] = useState<
    "canvas" | "desktop-preview" | "mobile-preview"
  >("canvas");
  const [previewTheme, setPreviewTheme] = useState<"light" | "dark">("light");
  const [layoutMode, setLayoutMode] = useState<PageLayoutMode>("desktop");
  const { preset: zoomPreset, setPreset: setZoomPreset, zoom: canvasZoom } =
    useCanvasZoom(canvasScrollRef, layoutMode, view === "canvas");
  const [toolDialogOpen, setToolDialogOpen] = useState(false);
  const [settingsTarget, setSettingsTarget] = useState<{
    sectionId: string;
    blockId: string | null;
  } | null>(() => value.sections[0] ? { sectionId: value.sections[0].id, blockId: null } : null);
  const [imageInspectorTab, setImageInspectorTab] =
    useState<ImageInspectorTab>("design");
  const [buttonInspectorTab, setButtonInspectorTab] =
    useState<ButtonInspectorTab>("design");
  const [textInspectorTab, setTextInspectorTab] =
    useState<TextInspectorTab>("design");
  const [galleryOpen, setGalleryOpen] = useState(false);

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
    setActiveSectionId(section.id);
    setSelected(null);
    setSettingsTarget({ sectionId: section.id, blockId: null });
  };

  const openTools = (sectionId?: string) => {
    if (sectionId) setActiveSectionId(sectionId);
    setToolDialogOpen(true);
  };

  const addBlock = (type: PageBlockType) => {
    const needsSettings = ["image", "button", "video", "form", "accordion", "feature-card", "callout", "pdf-viewer", "office-locations"].includes(type);
    const section =
      value.sections.find((item) => item.id === activeSectionId) ??
      value.sections.find((item) => item.id === selected?.sectionId) ??
      value.sections.at(-1);
    if (!section) {
      const nextSection = defaultSection();
      const block = createBlockForSection(type, nextSection);
      nextSection.blocks = [block];
      applyChange({ ...value, sections: [...value.sections, nextSection] }, "instant");
      setActiveSectionId(nextSection.id);
      setSelected({ sectionId: nextSection.id, blockId: block.id });
      setToolDialogOpen(false);
      setSettingsTarget({ sectionId: nextSection.id, blockId: block.id });
      if (needsSettings) {
        setImageInspectorTab("design");
        setButtonInspectorTab("design");
      }
      return;
    }

    setActiveSectionId(section.id);
    const block = createBlockForSection(type, section);
      updateSection(section.id, (current) => ({
      ...current,
      blocks: [...current.blocks, block],
      }), "instant");
    setSelected({ sectionId: section.id, blockId: block.id });
    setToolDialogOpen(false);
    setSettingsTarget({ sectionId: section.id, blockId: block.id });
    if (needsSettings) {
      setImageInspectorTab("design");
      setButtonInspectorTab("design");
    }
  };

  const addTemplate = (templateId: SectionTemplateId) => {
    const section = buildSectionTemplate(templateId, defaultSection, createBlockForSection);
    applyChange({ ...value, sections: [...value.sections, section] }, "instant");
    setActiveSectionId(section.id);
    setSelected(null);
    setSettingsTarget({ sectionId: section.id, blockId: null });
    setToolDialogOpen(false);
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
    if (selected?.blockId === blockId) setSelected(null);
    if (settingsTarget?.blockId === blockId) setSettingsTarget({ sectionId, blockId: null });
  };

  const duplicateBlock = (sectionId: string, blockId: string) => {
    const section = value.sections.find((item) => item.id === sectionId);
    const original = section?.blocks.find((item) => item.id === blockId);
    if (!section || !original) return;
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
    setActiveSectionId(sectionId);
    setSelected({ sectionId, blockId: duplicateId });
    setSettingsTarget({ sectionId, blockId: duplicateId });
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
    if (selected?.sectionId === sectionId) setSelected(null);
    if (activeSectionId === sectionId)
      setActiveSectionId(
        value.sections.find((section) => section.id !== sectionId)?.id ?? null,
      );
    if (settingsTarget?.sectionId === sectionId) {
      const nextSectionId = value.sections.find((section) => section.id !== sectionId)?.id ?? null;
      setSettingsTarget(nextSectionId ? { sectionId: nextSectionId, blockId: null } : null);
    }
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
    setActiveSectionId(sectionId);
    setSelected(blockId ? { sectionId, blockId } : null);
    setSettingsTarget({ sectionId, blockId });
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
    const placement = getBlockPlacement(selectedBlock, layoutMode);
    const columns = layoutMode === "mobile" ? PAGE_GRID.mobileColumns : PAGE_GRID.columns;
    const next = {
      ...placement,
      x: Math.max(0, Math.min(columns - placement.w, placement.x + dx)),
      y: Math.max(0, Math.min(499 - placement.h, placement.y + dy)),
    };
    updateSection(selected.sectionId, (section) => ({
      ...section,
      blocks: section.blocks.map((block) => block.id === selected.blockId
        ? setBlockPlacement(block, layoutMode, next)
        : block),
    }), "instant");
  };

  const escapeEditor = () => {
    if (toolDialogOpen) {
      setToolDialogOpen(false);
      return;
    }
    if (settingsTarget?.blockId) {
      setSelected(null);
      setSettingsTarget({ sectionId: settingsTarget.sectionId, blockId: null });
      return;
    }
    setSelected(null);
    setSettingsTarget(activeSectionId ? { sectionId: activeSectionId, blockId: null } : null);
  };

  const showSectionSettings = (sectionId: string) => {
    setSelected(null);
    setSettingsTarget({ sectionId, blockId: null });
  };

  const deleteSelected = () => {
    if (selected) removeBlock(selected.sectionId, selected.blockId);
  };

  const duplicateSelected = () => {
    if (selected) duplicateBlock(selected.sectionId, selected.blockId);
  };

  useKeyboardShortcuts({
    enabled: view === "canvas",
    onUndo: history.undo,
    onRedo: history.redo,
    onDelete: deleteSelected,
    onEscape: escapeEditor,
    onDuplicate: duplicateSelected,
    onNudge: nudgeSelected,
  });

  const settingsTitle = settingsBlock
    ? `Pengaturan ${TOOL_BY_TYPE[settingsBlock.component].label.toLowerCase()}`
    : "Pengaturan section";

  return (
    <div ref={shellRef} className={`page-builder-shell ${styles.builder}`}>
      <div ref={topbarRef} className="page-builder-topbar">
        <div className="page-builder-topbar-actions">
          {view === "canvas" && (
            <button
              type="button"
              onClick={addSection}
              className="page-builder-toolbar-button"
            >
              <Plus size={15} /> Section baru
            </button>
          )}
          {view === "canvas" && (
            <>
              <button type="button" className="page-builder-toolbar-button" onClick={() => openTools()}>
                <Plus size={15} /> Tambah
              </button>
              <div className="page-builder-history-controls" role="group" aria-label="Riwayat perubahan">
                <button type="button" aria-label="Urungkan" title="Urungkan (Ctrl+Z)" disabled={!canUndo} onClick={undo}><Undo2 size={15} /></button>
                <button type="button" aria-label="Ulangi" title="Ulangi (Ctrl+Y)" disabled={!canRedo} onClick={redo}><Redo2 size={15} /></button>
              </div>
            </>
          )}
          <div
            className="page-builder-view-switch"
            role="group"
            aria-label="Mode editor dan pratinjau"
          >
            <button
              type="button"
              aria-pressed={view === "canvas"}
              onClick={() => setView("canvas")}
            >
              <Type size={14} /> Kanvas
            </button>
            <button
              type="button"
              aria-pressed={view === "desktop-preview"}
              onClick={() => setView("desktop-preview")}
            >
              <Monitor size={14} /> Desktop
            </button>
            <button
              type="button"
              aria-pressed={view === "mobile-preview"}
              onClick={() => setView("mobile-preview")}
            >
              <Smartphone size={14} /> Mobile
            </button>
          </div>
          {view !== "canvas" && (
            <div
              className="page-builder-view-switch page-builder-theme-switch"
              role="group"
              aria-label="Tema preview publik"
            >
              <button
                type="button"
                aria-label="Preview tema terang"
                title="Preview tema terang"
                aria-pressed={previewTheme === "light"}
                onClick={() => setPreviewTheme("light")}
              >
                <Sun size={14} /> Terang
              </button>
              <button
                type="button"
                aria-label="Preview tema gelap"
                title="Preview tema gelap"
                aria-pressed={previewTheme === "dark"}
                onClick={() => setPreviewTheme("dark")}
              >
                <Moon size={14} /> Gelap
              </button>
            </div>
          )}
          {view === "canvas" && (
            <div
              className="page-builder-view-switch page-builder-layout-switch"
              role="group"
              aria-label="Pilih layout yang diedit"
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
              <select value={zoomPreset} onChange={(event) => setZoomPreset(event.target.value as CanvasZoomPreset)} aria-label="Skala kanvas">
                <option value="fit">Fit</option>
                <option value="100">100%</option>
                <option value="75">75%</option>
                <option value="50">50%</option>
              </select>
            </label>
          )}
          {onSave && (
            <button
              type="button"
              onClick={onSave}
              disabled={isSaving || !canSave}
              className="page-builder-toolbar-button page-builder-save-button"
              title="Simpan tanpa meninggalkan Page Builder"
            >
              <Save size={15} />
              {isSaving ? "Menyimpan..." : "Simpan"}
            </button>
          )}
        </div>
      </div>

      <main className="page-builder-workspace">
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

              setSelected(null);
              const section = target.closest<HTMLElement>("[data-builder-section]");
              const sectionId = section?.dataset.builderSection;
              if (sectionId) {
                setActiveSectionId(sectionId);
                setSettingsTarget({ sectionId, blockId: null });
              } else {
                setSettingsTarget(activeSectionId ? { sectionId: activeSectionId, blockId: null } : null);
              }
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
                      onMouseEnter={() => setActiveSectionId(section.id)}
                      onClick={() => setActiveSectionId(section.id)}
                      onFocus={() => setActiveSectionId(section.id)}
                    >
                      <div className="page-builder-section-tools">
                        <span className="page-builder-layer-label">
                          Section {index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => openTools(section.id)}
                        >
                          <Plus size={14} /> Tambah blok
                        </button>
                        <button
                          type="button"
                          aria-label="Pengaturan section"
                          onClick={() => openSettings(section.id)}
                        >
                          <Settings2 size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label="Pindahkan section ke atas"
                          disabled={index === 0}
                          onClick={() => moveSection(section.id, -1)}
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label="Pindahkan section ke bawah"
                          disabled={index === value.sections.length - 1}
                          onClick={() => moveSection(section.id, 1)}
                        >
                          <ArrowDown size={14} />
                        </button>
                        <button
                          type="button"
                          aria-label="Hapus section"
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
                        onSelectBlock={(blockId) => {
                          setActiveSectionId(section.id);
                          setSelected({ sectionId: section.id, blockId });
                          setSettingsTarget({ sectionId: section.id, blockId });
                        }}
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
                        onWrite={() => setSettingsTarget({ sectionId: section.id, blockId: null })}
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
                  <p>Mulai susun halaman dengan section pertama.</p>
                  <button
                    type="button"
                    onClick={addSection}
                    className="page-builder-toolbar-button"
                  >
                    <Plus size={15} /> Buat section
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
              <Plus size={17} /> Tambah blok
            </button>
            <button
              type="button"
              className="page-builder-floating-icon"
              aria-label="Pengaturan section terpilih"
              disabled={!activeSectionId}
              onClick={() => activeSectionId && openSettings(activeSectionId)}
            >
              <Settings2 size={17} />
            </button>
          </div>
        )}

        {view === "canvas" && toolDialogOpen && (
          <BlockLibraryDrawer
            onClose={() => setToolDialogOpen(false)}
            onAddBlock={addBlock}
            onAddTemplate={addTemplate}
          />
        )}

        {view === "canvas" && settingsTarget && settingsSection && settingsBlock?.component === "image" && (
          <RightSidebar title="Pengaturan gambar" onClose={() => showSectionSettings(settingsTarget.sectionId)} block={settingsBlock} layoutMode={layoutMode} onPlacementChange={onPlacementChange}>
            <PageImageInspector
              block={settingsBlock}
              activeTab={imageInspectorTab}
              onTabChange={setImageInspectorTab}
              onPropsChange={(partial) => updateBlockProps(settingsTarget.sectionId, settingsBlock.id, { ...settingsBlock.props, ...partial })}
              onOpenMedia={() => setGalleryOpen(true)}
              onDelete={() => removeBlock(settingsTarget.sectionId, settingsBlock.id)}
              onClose={() => showSectionSettings(settingsTarget.sectionId)}
            />
          </RightSidebar>
        )}

        {view === "canvas" && settingsTarget && settingsSection && settingsBlock?.component === "button" && (
          <RightSidebar title="Pengaturan tombol" onClose={() => showSectionSettings(settingsTarget.sectionId)} block={settingsBlock} layoutMode={layoutMode} onPlacementChange={onPlacementChange}>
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
          <RightSidebar title="Pengaturan teks" onClose={() => showSectionSettings(settingsTarget.sectionId)} block={settingsBlock} layoutMode={layoutMode} onPlacementChange={onPlacementChange}>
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
            title="Pengaturan dokumen PDF"
            onClose={() => showSectionSettings(settingsTarget.sectionId)}
            block={settingsBlock}
            layoutMode={layoutMode}
            onPlacementChange={onPlacementChange}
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
            title="Daftar artikel kategori"
            onClose={() => showSectionSettings(settingsTarget.sectionId)}
            block={settingsBlock}
            layoutMode={layoutMode}
            onPlacementChange={onPlacementChange}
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

        {view === "canvas" && settingsTarget && settingsSection && settingsBlock && ["accordion", "feature-card", "callout", "office-locations"].includes(settingsBlock.component) && (
          <NewBlockInspector
            block={settingsBlock}
            onPropsChange={(partial) => updateBlockProps(settingsTarget.sectionId, settingsBlock.id, { ...settingsBlock.props, ...partial })}
            onDelete={() => removeBlock(settingsTarget.sectionId, settingsBlock.id)}
            onClose={() => showSectionSettings(settingsTarget.sectionId)}
            onOpenMedia={() => setGalleryOpen(true)}
            onPlacementChange={onPlacementChange}
            layoutMode={layoutMode}
          />
        )}

        {view === "canvas" && settingsTarget && settingsSection && (!settingsBlock || !["image", "button", "text", "accordion", "feature-card", "callout", "article-feed", "pdf-viewer", "office-locations"].includes(settingsBlock.component)) && (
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
            setGalleryOpen={setGalleryOpen}
            onPlacementChange={onPlacementChange}
            onClose={() => showSectionSettings(settingsTarget.sectionId)}
          />
        )}

        {view === "canvas" && galleryOpen && settingsTarget && settingsBlock && ["image", "feature-card"].includes(settingsBlock.component) && (
          <MediaDialog
            multi={false}
            onClose={() => setGalleryOpen(false)}
            onSelect={(media) => {
              updateBlockProps(settingsTarget.sectionId, settingsBlock.id, {
                ...settingsBlock.props,
                mediaId: media.id,
                media,
                alt: media.alt ?? "",
              });
              setGalleryOpen(false);
            }}
            onSelectMulti={() => setGalleryOpen(false)}
          />
        )}
      </main>
    </div>
  );
}

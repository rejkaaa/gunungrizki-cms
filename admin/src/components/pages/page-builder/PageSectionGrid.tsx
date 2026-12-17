import { useCallback, useEffect, useRef, useState } from "react";
import {
  PAGE_GRID,
  getBlockPlacement,
  setBlockPlacement,
  type PageBlockProps,
  type PageBuilderBlock,
  type PageBuilderSection,
  type PageLayoutMode,
} from "@/features/pages/page-layout";
import { measureTextGrid } from "./text-editor";
import { sectionContentRows } from "./block-model";
import { EditorBlock } from "./EditorBlock";

export function PageSectionGrid({
  section,
  mode,
  selectedBlockId,
  onSelectBlock,
  onChangeBlock,
  onDeleteBlock,
  onDuplicateBlock,
  onLayerChange,
  onOpenSettings,
  onWrite,
  onBlocksChange,
  onInteractionStart,
  onInteractionEnd,
  zoom,
}: {
  section: PageBuilderSection;
  mode: PageLayoutMode;
  selectedBlockId: string | null;
  onSelectBlock: (id: string) => void;
  onChangeBlock: (id: string, props: PageBlockProps) => void;
  onDeleteBlock: (id: string) => void;
  onDuplicateBlock: (id: string) => void;
  onLayerChange: (id: string, direction: -1 | 1) => void;
  onOpenSettings: (id: string) => void;
  onWrite: (id: string) => void;
  onBlocksChange: (sectionId: string, blocks: PageBuilderBlock[]) => void;
  onInteractionStart: () => void;
  onInteractionEnd: () => void;
  zoom: number;
}) {
  const gridRef = useRef<HTMLDivElement>(null);
  const interactionRef = useRef<{
    blockId: string;
    kind: "move" | "resize";
    direction: string;
    pointerId: number;
    element: HTMLElement;
    startX: number;
    startY: number;
    pitchX: number;
    startWidth: number;
    startHeight: number;
    placement: ReturnType<typeof getBlockPlacement>;
    latestPlacement: ReturnType<typeof getBlockPlacement>;
  } | null>(null);
  const settlingMotionRef = useRef<{
    element: HTMLElement;
    frame: number;
    timer: number;
    onEnd: (event: TransitionEvent) => void;
  } | null>(null);
  const [interacting, setInteracting] = useState(false);
  const [smartGuides, setSmartGuides] = useState<{ vertical: number[]; horizontal: number[] }>({ vertical: [], horizontal: [] });
  const columns =
    mode === "mobile" ? PAGE_GRID.mobileColumns : PAGE_GRID.columns;
  const rows = Math.max(
    mode === "mobile" ? section.mobileMinRows : section.minRows,
    sectionContentRows(section, mode),
  );
  const gridTemplateColumns =
    mode === "mobile"
      ? `repeat(${columns}, minmax(0, 1fr))`
      : `repeat(${columns}, ${PAGE_GRID.cellWidth}px)`;
  const gridTemplateRows = `repeat(${rows}, ${PAGE_GRID.cellHeight}px)`;

  const savePlacement = (
    blockId: string,
    placement: ReturnType<typeof getBlockPlacement>,
  ) => {
    onBlocksChange(
      section.id,
      section.blocks.map((block) =>
        block.id === blockId
          ? setBlockPlacement(block, mode, placement)
          : block,
      ),
    );
  };

  const clearSettlingMotion = useCallback(() => {
    const settling = settlingMotionRef.current;
    if (!settling) return;
    window.cancelAnimationFrame(settling.frame);
    window.clearTimeout(settling.timer);
    settling.element.removeEventListener("transitionend", settling.onEnd);
    settling.element.style.transition = "";
    settling.element.style.transform = "";
    settling.element.style.transformOrigin = "";
    settling.element.classList.remove("is-dragging");
    settlingMotionRef.current = null;
  }, []);

  const settleElementToGrid = useCallback(
    (element: HTMLElement) => {
      clearSettlingMotion();
      const finish = (event?: TransitionEvent) => {
        if (
          event &&
          (event.target !== element || event.propertyName !== "transform")
        )
          return;
        clearSettlingMotion();
      };
      const onEnd = (event: TransitionEvent) => finish(event);
      element.addEventListener("transitionend", onEnd);
      element.style.transition = "none";
      void element.offsetWidth;
      const settling = {
        element,
        frame: 0,
        timer: 0,
        onEnd,
      };
      settlingMotionRef.current = settling;
      settling.frame = window.requestAnimationFrame(() => {
        if (settlingMotionRef.current !== settling) return;
        element.classList.remove("is-dragging");
        element.style.transition =
          "transform 260ms cubic-bezier(0.18, 0.72, 0.2, 1)";
        element.style.transform = "translate3d(0px, 0px, 0px)";
        settling.timer = window.setTimeout(() => finish(), 320);
      });
    },
    [clearSettlingMotion],
  );

  useEffect(() => () => clearSettlingMotion(), [clearSettlingMotion]);

  const onTextGridMeasure = (blockId: string, measuredRows: number) => {
    const block = section.blocks.find((item) => item.id === blockId);
    if (!block) return;
    if (
      interactionRef.current?.blockId === blockId &&
      interactionRef.current.kind === "resize"
    ) {
      return;
    }
    const current = getBlockPlacement(block, mode);
    const height =
      current.manualHeight || block.props.manualHeight === true
        ? Math.max(current.h, measuredRows)
        : measuredRows;
    if (height === current.h) return;
    savePlacement(blockId, { ...current, h: height });
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    const item = target.closest<HTMLElement>("[data-builder-block]");
    const resizeHandle = target.closest<HTMLElement>("[data-resize-direction]");
    const blockId = item?.dataset.builderBlock;
    if (!item || !blockId) return;

    if (
      !resizeHandle &&
      target.closest(
        ".page-builder-block-tools, .ProseMirror, [contenteditable='true'], input, textarea, select, a, button",
      )
    ) {
      return;
    }

    const block = section.blocks.find((candidate) => candidate.id === blockId);
    if (!block) return;
    const kind = resizeHandle ? "resize" : "move";
    if (kind === "move" && mode === "desktop" && block.props.pinned === true)
      return;
    if (kind === "move" && mode === "mobile" && block.props.pinned === true)
      return;

    const grid = gridRef.current;
    if (!grid) return;
    const rect = grid.getBoundingClientRect();
    clearSettlingMotion();
    item.style.transition = "none";
    item.style.transform = "none";
    item.style.transformOrigin = "left top";
    item.classList.add("is-dragging");
    const blockRect = item.getBoundingClientRect();
    const placement = getBlockPlacement(block, mode);
    const pitchX = (rect.width + PAGE_GRID.gap * zoom) / columns;
    interactionRef.current = {
      blockId,
      kind,
      direction: resizeHandle?.dataset.resizeDirection ?? "",
      pointerId: event.pointerId,
      element: item,
      startX: event.clientX,
      startY: event.clientY,
      pitchX,
      startWidth: blockRect.width,
      startHeight: blockRect.height,
      placement,
      latestPlacement: placement,
    };
    onInteractionStart();
    grid.setPointerCapture(event.pointerId);
    onSelectBlock(blockId);
    setInteracting(true);
    setSmartGuides({ vertical: [], horizontal: [] });
    event.preventDefault();
  };

  const updateSmartGuides = (movingId: string, candidate: ReturnType<typeof getBlockPlacement>) => {
    const vertical = new Set<number>();
    const horizontal = new Set<number>();
    const near = (a: number, b: number) => Math.abs(a - b) < 0.01;
    const axisWidth = (gridRef.current?.clientWidth ?? PAGE_GRID.contentWidth) + PAGE_GRID.gap;
    const xPosition = (placement: ReturnType<typeof getBlockPlacement>, edge: "start" | "end" | "center") => {
      const span = placement.w;
      const cell = (placement.x + (edge === "start" ? 0 : edge === "end" ? span : span / 2)) * axisWidth / columns;
      return cell - (edge === "end" ? PAGE_GRID.gap : edge === "center" ? PAGE_GRID.gap / 2 : 0);
    };
    const yPosition = (placement: ReturnType<typeof getBlockPlacement>, edge: "start" | "end" | "center") => {
      const span = placement.h;
      const cell = (placement.y + (edge === "start" ? 0 : edge === "end" ? span : span / 2)) * PAGE_GRID.rowPitch;
      return cell - (edge === "end" ? PAGE_GRID.gap : edge === "center" ? PAGE_GRID.gap / 2 : 0);
    };
    for (const other of section.blocks) {
      if (other.id === movingId) continue;
      const placement = getBlockPlacement(other, mode);
      for (const ownEdge of ["start", "end", "center"] as const) {
        for (const otherEdge of ["start", "end", "center"] as const) {
          const ownPosition = xPosition(candidate, ownEdge);
          const otherPosition = xPosition(placement, otherEdge);
          if (near(ownPosition, otherPosition)) vertical.add(otherPosition);
        }
      }
      for (const ownEdge of ["start", "end", "center"] as const) {
        for (const otherEdge of ["start", "end", "center"] as const) {
          const ownPosition = yPosition(candidate, ownEdge);
          const otherPosition = yPosition(placement, otherEdge);
          if (near(ownPosition, otherPosition)) horizontal.add(otherPosition);
        }
      }
    }
    setSmartGuides({ vertical: [...vertical], horizontal: [...horizontal] });
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const interaction = interactionRef.current;
    if (!interaction || interaction.pointerId !== event.pointerId) return;
    const deltaPixelsX = event.clientX - interaction.startX;
    const deltaPixelsY = event.clientY - interaction.startY;
    const deltaX = Math.round(deltaPixelsX / interaction.pitchX);
    const rowPitch = PAGE_GRID.rowPitch * zoom;
    const deltaY = Math.round(deltaPixelsY / rowPitch);
    const next = { ...interaction.placement };

    if (interaction.kind === "move") {
      next.x = Math.max(0, Math.min(columns - next.w, next.x + deltaX));
      next.y = Math.max(0, Math.min(499, next.y + deltaY));
    } else {
      const direction = interaction.direction;
      const right = next.x + next.w;
      const bottom = next.y + next.h;
      if (direction.includes("e")) {
        next.w = Math.max(1, Math.min(columns - next.x, next.w + deltaX));
      }
      if (direction.includes("w")) {
        const left = Math.max(0, Math.min(right - 1, next.x + deltaX));
        next.w = right - left;
        next.x = left;
      }
      if (direction.includes("s")) {
        next.h = Math.max(1, Math.min(500 - next.y, next.h + deltaY));
      }
      if (direction.includes("n")) {
        const top = Math.max(0, Math.min(bottom - 1, next.y + deltaY));
        next.h = bottom - top;
        next.y = top;
      }
    }

    updateSmartGuides(interaction.blockId, next);

    if (interaction.kind === "move") {
      const minOffsetX = -interaction.placement.x * interaction.pitchX;
      const maxOffsetX =
        (columns - interaction.placement.x - interaction.placement.w) *
        interaction.pitchX;
      const minOffsetY = -interaction.placement.y * rowPitch;
      const maxOffsetY = (499 - interaction.placement.y) * rowPitch;
      const offsetX = Math.max(minOffsetX, Math.min(maxOffsetX, deltaPixelsX));
      const offsetY = Math.max(minOffsetY, Math.min(maxOffsetY, deltaPixelsY));
      // Elemen berada di dalam canvas ber-`zoom`, jadi translate dihitung dalam
      // koordinat lokal (belum diskalakan). Bagi dengan zoom agar blok persis
      // mengikuti kursor.
      interaction.element.style.transform = `translate3d(${offsetX / zoom}px, ${offsetY / zoom}px, 0)`;
      interactionRef.current = { ...interaction, latestPlacement: next };
      event.preventDefault();
      return;
    } else {
      const direction = interaction.direction;
      const scaledGap = PAGE_GRID.gap * zoom;
      const scaledRowPitch = PAGE_GRID.rowPitch * zoom;
      const currentWidth = next.w * interaction.pitchX - scaledGap;
      const currentHeight = next.h * scaledRowPitch - scaledGap;
      const minWidth = Math.max(1, interaction.pitchX - scaledGap);
      const minHeight = PAGE_GRID.cellHeight * zoom;
      const rightEdge = interaction.placement.x + interaction.placement.w;
      const bottomEdge = interaction.placement.y + interaction.placement.h;
      const maxWidth = direction.includes("w")
        ? rightEdge * interaction.pitchX - scaledGap
        : (columns - interaction.placement.x) * interaction.pitchX -
          scaledGap;
      const maxHeight = direction.includes("n")
        ? bottomEdge * scaledRowPitch - scaledGap
        : (500 - interaction.placement.y) * scaledRowPitch - scaledGap;
      const targetWidth = Math.max(
        minWidth,
        Math.min(
          maxWidth,
          interaction.startWidth +
            (direction.includes("e")
              ? deltaPixelsX
              : direction.includes("w")
                ? -deltaPixelsX
                : 0),
        ),
      );
      const targetHeight = Math.max(
        minHeight,
        Math.min(
          maxHeight,
          interaction.startHeight +
            (direction.includes("s")
              ? deltaPixelsY
              : direction.includes("n")
                ? -deltaPixelsY
                : 0),
        ),
      );
      const scaleX =
        direction.includes("e") || direction.includes("w")
          ? targetWidth / Math.max(minWidth, currentWidth)
          : 1;
      const scaleY =
        direction.includes("n") || direction.includes("s")
          ? targetHeight / Math.max(minHeight, currentHeight)
          : 1;
      const originX = direction.includes("w") ? "right" : "left";
      const originY = direction.includes("n") ? "bottom" : "top";
      interaction.element.style.transformOrigin = `${originX} ${originY}`;
      interaction.element.style.transform = `scale(${scaleX}, ${scaleY})`;
    }

    if (
      next.x === interaction.latestPlacement.x &&
      next.y === interaction.latestPlacement.y &&
      next.w === interaction.latestPlacement.w &&
      next.h === interaction.latestPlacement.h
    ) {
      return;
    }

    interactionRef.current = { ...interaction, latestPlacement: next };
    savePlacement(interaction.blockId, next);
    event.preventDefault();
  };

  const finishInteraction = (event: React.PointerEvent<HTMLDivElement>) => {
    const interaction = interactionRef.current;
    if (!interaction || interaction.pointerId !== event.pointerId) return;
    const block = section.blocks.find(
      (item) => item.id === interaction.blockId,
    );
    let finalPlacement = interaction.latestPlacement;

    if (interaction.kind === "move") {
      const deltaX = Math.round(
        (event.clientX - interaction.startX) / interaction.pitchX,
      );
      const rowPitch = PAGE_GRID.rowPitch * zoom;
      const deltaY = Math.round((event.clientY - interaction.startY) / rowPitch);
      finalPlacement = {
        ...interaction.placement,
        x: Math.max(
          0,
          Math.min(
            columns - interaction.placement.w,
            interaction.placement.x + deltaX,
          ),
        ),
        y: Math.max(0, Math.min(499, interaction.placement.y + deltaY)),
      };
      const deltaPixelsX = event.clientX - interaction.startX;
      const deltaPixelsY = event.clientY - interaction.startY;
      const boundedOffsetX = Math.max(
        -interaction.placement.x * interaction.pitchX,
        Math.min(
          (columns - interaction.placement.x - interaction.placement.w) *
            interaction.pitchX,
          deltaPixelsX,
        ),
      );
      const boundedOffsetY = Math.max(
        -interaction.placement.y * rowPitch,
        Math.min(
          (499 - interaction.placement.y) * rowPitch,
          deltaPixelsY,
        ),
      );
      const residualX =
        boundedOffsetX -
        (finalPlacement.x - interaction.placement.x) * interaction.pitchX;
      const residualY =
        boundedOffsetY -
        (finalPlacement.y - interaction.placement.y) * rowPitch;
      interaction.element.style.transform = `translate3d(${residualX / zoom}px, ${residualY / zoom}px, 0)`;
      if (
        finalPlacement.x !== interaction.placement.x ||
        finalPlacement.y !== interaction.placement.y
      ) {
        savePlacement(interaction.blockId, finalPlacement);
      }
    } else if (interaction.kind === "resize" && block) {
      if (block.component === "text") {
        const content = gridRef.current?.querySelector<HTMLElement>(
          `[data-builder-block="${CSS.escape(block.id)}"] .page-builder-inline-text-content.ProseMirror`,
        );
        const measuredRows = content
          ? measureTextGrid(content)?.rows
          : undefined;
        if (measuredRows) {
          finalPlacement = {
            ...finalPlacement,
            h: Math.max(finalPlacement.h, measuredRows),
          };
        }
        if (finalPlacement.h !== interaction.placement.h) {
          finalPlacement.manualHeight = true;
        }
      }
      savePlacement(interaction.blockId, finalPlacement);
    }

    interactionRef.current = null;
    onInteractionEnd();
    setInteracting(false);
    setSmartGuides({ vertical: [], horizontal: [] });
    settleElementToGrid(interaction.element);
    const grid = gridRef.current;
    if (grid?.hasPointerCapture(event.pointerId)) {
      grid.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <div
      className={[
        "page-builder-grid-frame",
        mode === "mobile" ? "is-mobile-layout" : "",
        interacting ? "is-interacting" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        width: mode === "desktop" ? `${PAGE_GRID.contentWidth}px` : "100%",
      }}
    >
      {interacting && (
        <div
          className="page-builder-grid-guides"
          aria-hidden="true"
          style={{
            gridTemplateColumns,
            gridTemplateRows,
            gap: `${PAGE_GRID.gap}px`,
          }}
        >
          {Array.from({ length: rows * columns }, (_, index) => (
            <span key={index} />
          ))}
        </div>
      )}
      {interacting && (smartGuides.vertical.length > 0 || smartGuides.horizontal.length > 0) && (
        <div className="page-builder-smart-guides" aria-hidden="true">
          {smartGuides.vertical.map((column) => (
            <span key={`v-${column}`} className="is-vertical" style={{ left: `${column}px` }} />
          ))}
          {smartGuides.horizontal.map((row) => (
            <span key={`h-${row}`} className="is-horizontal" style={{ top: `${row}px` }} />
          ))}
        </div>
      )}
      <div
        ref={gridRef}
        className={`page-builder-grid ${mode === "mobile" ? "is-mobile-layout" : ""}`}
        style={{
          gridTemplateColumns,
          gridTemplateRows,
          minHeight: `${rows * PAGE_GRID.rowPitch - PAGE_GRID.gap}px`,
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finishInteraction}
        onPointerCancel={finishInteraction}
      >
        {section.blocks.map((block) => {
          const placement = getBlockPlacement(block, mode);
          const visibleBlock = {
            ...block,
            x: placement.x,
            y: placement.y,
            w: placement.w,
            h: placement.h,
            zIndex: placement.zIndex,
          };
          const selected = selectedBlockId === block.id;
          return (
            <div
              key={block.id}
              className={`page-builder-grid-item ${selected ? "is-selected" : ""}`}
              data-builder-block={block.id}
              style={{
                gridColumn: `${placement.x + 1} / span ${placement.w}`,
                gridRow: `${placement.y + 1} / span ${placement.h}`,
                zIndex: placement.zIndex,
              }}
            >
              <EditorBlock
                block={visibleBlock}
                sectionColor={section.color ?? "#263238"}
                sectionThemeMode={section.themeMode}
                sectionBackground={section.backgroundColor ?? "#ffffff"}
                onSelect={() => onSelectBlock(block.id)}
                onChange={(props) => onChangeBlock(block.id, props)}
                onTextGridMeasure={(measuredRows) =>
                  onTextGridMeasure(block.id, measuredRows)
                }
                onLayerChange={(direction) =>
                  onLayerChange(block.id, direction)
                }
                onSettings={() => onOpenSettings(block.id)}
                onWrite={() => onWrite(block.id)}
                onDelete={() => onDeleteBlock(block.id)}
                onDuplicate={() => onDuplicateBlock(block.id)}
              />
              {selected && (
                <div className="page-builder-resize-handles">
                  {[
                    ["n", "Atas"],
                    ["ne", "Kanan atas"],
                    ["e", "Kanan"],
                    ["se", "Kanan bawah"],
                    ["s", "Bawah"],
                    ["sw", "Kiri bawah"],
                    ["w", "Kiri"],
                    ["nw", "Kiri atas"],
                  ].map(([direction, label]) => (
                    <button
                      key={direction}
                      type="button"
                      className={`page-builder-resize-handle is-${direction}`}
                      data-resize-direction={direction}
                      aria-label={`Ubah ukuran blok dari sisi ${label.toLowerCase()}`}
                      title={`Ubah ukuran · ${label}`}
                      onPointerDown={(event) => event.preventDefault()}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}


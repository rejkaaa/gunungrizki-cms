import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Layers, Plus } from "lucide-react";
import { TOOL_BY_TYPE } from "./block-utils";
import { blockLayerName } from "./block-layer-name";
import styles from "./LayersPanel.module.css";

type LayerBlock = { id: string; component: string; props?: Record<string, unknown> };
type LayerSection = { id: string; blocks: LayerBlock[] };

export function LayersPanel({
  sections,
  activeSectionId,
  selected,
  onSelectSection,
  onSelectBlock,
  onMoveSection,
  onAddSection,
}: {
  sections: LayerSection[];
  activeSectionId: string | null;
  selected: { sectionId: string; blockId: string } | null;
  onSelectSection: (sectionId: string) => void;
  onSelectBlock: (sectionId: string, blockId: string) => void;
  onMoveSection: (sectionId: string, direction: -1 | 1) => void;
  onAddSection: () => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        type="button"
        className={`${styles.fab} ${open ? styles.fabOpen : ""}`}
        aria-expanded={open}
        aria-controls="page-builder-layers"
        aria-label="Layers"
        title="Layers"
        onClick={() => setOpen((value) => !value)}
      >
        <Layers size={20} aria-hidden="true" />
      </button>
      {open && (
    <aside id="page-builder-layers" className={styles.panel} aria-label="Layers">
      <h3 className={styles.title}>Layers</h3>
      <ul className={styles.list}>
        {sections.map((section, index) => {
          const sectionOn = activeSectionId === section.id && !selected;
          return (
            <li key={section.id}>
              <div className={`${styles.section} ${sectionOn ? styles.on : ""}`}>
                <button type="button" className={styles.sectionName} onClick={() => onSelectSection(section.id)}>
                  Section {index + 1}
                </button>
                <button type="button" className={styles.iconBtn} aria-label={`Move section ${index + 1} up`} disabled={index === 0} onClick={() => onMoveSection(section.id, -1)}>
                  <ChevronUp size={14} />
                </button>
                <button type="button" className={styles.iconBtn} aria-label={`Move section ${index + 1} down`} disabled={index === sections.length - 1} onClick={() => onMoveSection(section.id, 1)}>
                  <ChevronDown size={14} />
                </button>
              </div>
              {section.blocks.length === 0 ? (
                <p className={styles.empty}>Belum ada blok</p>
              ) : (
                <ul className={styles.blocks}>
                  {section.blocks.map((block) => {
                    const on = selected?.sectionId === section.id && selected.blockId === block.id;
                    const typeLabel = TOOL_BY_TYPE[block.component as keyof typeof TOOL_BY_TYPE]?.label ?? block.component;
                    const content = blockLayerName(block.component, block.props);
                    const label = content || typeLabel;
                    return (
                      <li key={block.id}>
                        <button
                          type="button"
                          className={`${styles.block} ${on ? styles.on : ""}`}
                          title={content ? `${typeLabel}: ${content}` : typeLabel}
                          aria-label={content ? `${typeLabel}: ${content}` : typeLabel}
                          onClick={() => onSelectBlock(section.id, block.id)}
                        >
                          <span className={styles.dot} aria-hidden="true" />
                          <span className={styles.blockName}>{label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      <button type="button" className={styles.add} onClick={onAddSection}>
        <Plus size={15} /> Add section
      </button>
    </aside>
      )}
    </div>
  );
}

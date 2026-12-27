import { InspectorTabs } from "./InspectorTabs";
import { SelectControl } from "@/components/ui/SelectControl";
import { useState } from "react";
import { ArrowLeft, Image as ImageIcon, Trash2, X } from "lucide-react";
import type { PageBlockProps, PageBuilderBlock } from "@/features/pages/page-layout";
import { ControlRow, NumberField, Segmented, ToggleRow } from "./typography-controls";
import { InspectorSection } from "./InspectorSection";
import { BorderRadiusControl, IMAGE_ASPECT_RATIOS, IMAGE_SHAPE_OPTIONS, boundedNumberProp, imageShapeClipPath, mediaProp, stringProp } from "./block-utils";

export type ImageInspectorTab = "content" | "design" | "animation";

const IMAGE_TABS = [
  ["content", "Content"],
  ["design", "Design"],
  ["animation", "Animation"],
] as const;

export function PageImageInspector({
  block,
  activeTab,
  onTabChange,
  onPropsChange,
  onOpenMedia,
  onDelete,
  onClose,
}: {
  block: PageBuilderBlock;
  activeTab: ImageInspectorTab;
  onTabChange: (tab: ImageInspectorTab) => void;
  onPropsChange: (props: PageBlockProps) => void;
  onOpenMedia: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [shapePickerOpen, setShapePickerOpen] = useState(false);
  const props = block.props;
  const imageMode = stringProp(
    props,
    "imageDisplayMode",
    stringProp(props, "fit", "cover") === "contain" ? "fit" : "fill",
  );
  const setImageMode = (mode: "fit" | "fill" | "shape") => {
    onPropsChange({
      imageDisplayMode: mode,
      fit: mode === "fit" ? "contain" : "cover",
      ...(mode === "shape"
        ? {
            imageShape:
              stringProp(props, "imageShape", "circle") === "rectangle"
                ? "circle"
                : stringProp(props, "imageShape", "circle"),
            imageAspectRatio: stringProp(props, "imageAspectRatio", "1:1"),
          }
        : {}),
    });
  };

  return (
    <aside
      className="page-builder-image-inspector"
      role="dialog"
      aria-label="Image settings"
    >
      {activeTab === "design" && shapePickerOpen ? (
        <div className="page-builder-image-shape-header">
          <button type="button" onClick={() => setShapePickerOpen(false)}>
            <ArrowLeft size={15} /> Kembali
          </button>
          <span>Bentuk</span>
          <button
            type="button"
            className="page-builder-image-inspector-close"
          aria-label="Tutup pengaturan gambar"
            onClick={onClose}
          >
            <X size={15} />
          </button>
        </div>
      ) : (
        <InspectorTabs
          label="Image settings"
          tabs={IMAGE_TABS}
          value={activeTab}
          onChange={onTabChange}
          trailing={
            <button
              type="button"
              className="page-builder-image-inspector-close"
              aria-label="Tutup pengaturan gambar"
              onClick={onClose}
            >
              <X size={15} />
            </button>
          }
        />
      )}

      <div className="page-builder-image-inspector-body">
        {activeTab === "content" && (
          <div className="page-builder-inspector-fields">
            <button
              type="button"
              className="page-builder-media-button"
              onClick={onOpenMedia}
            >
              <ImageIcon size={15} />
              {mediaProp(props) ? "Ganti gambar" : "Pilih gambar"}
            </button>
            <label>
              Teks alternatif
              <input
                value={stringProp(props, "alt", mediaProp(props)?.alt ?? "")}
                onChange={(event) => onPropsChange({ alt: event.target.value })}
                placeholder="Describe the image"
              />
            </label>
            <label>
              Keterangan
              <input
                value={stringProp(props, "caption")}
                onChange={(event) =>
                  onPropsChange({ caption: event.target.value })
                }
                placeholder="Opsional"
              />
            </label>
          </div>
        )}

        {activeTab === "design" &&
          (shapePickerOpen ? (
            <div className="page-builder-image-shape-picker">
              <div
                className="page-builder-image-shape-ratios"
                role="group"
                aria-label="Shape ratio"
              >
                {IMAGE_ASPECT_RATIOS.map((ratio) => (
                  <button
                    type="button"
                    key={ratio}
                    aria-pressed={
                      stringProp(props, "imageAspectRatio", "1:1") === ratio
                    }
                    onClick={() => onPropsChange({ imageAspectRatio: ratio })}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
              <div
                className="page-builder-image-shape-grid"
                role="group"
                aria-label="Image shape"
              >
                {IMAGE_SHAPE_OPTIONS.map(([shape, label]) => (
                  <button
                    type="button"
                    key={shape}
                    aria-label={label}
                    title={label}
                    aria-pressed={
                      stringProp(props, "imageShape", "circle") === shape
                    }
                    onClick={() =>
                      onPropsChange({
                        imageDisplayMode: "shape",
                        imageShape: shape,
                      })
                    }
                  >
                    <span
                      className="page-builder-image-shape-sample"
                      style={{ clipPath: imageShapeClipPath(shape) }}
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="page-builder-image-design pbi-flush">
              <InspectorSection id="image.display" title="Display" summary={imageMode}>
                <Segmented
                  label="Image mode"
                  value={(imageMode === "fit" || imageMode === "shape" ? imageMode : "fill") as "fit" | "fill" | "shape"}
                  options={[
                    { value: "fit", title: "Fit", label: "Fit" },
                    { value: "fill", title: "Fill", label: "Fill" },
                    { value: "shape", title: "Shape", label: "Shape" },
                  ]}
                  onChange={(mode) => {
                    setImageMode(mode);
                    if (mode === "shape") setShapePickerOpen(true);
                  }}
                />
                {imageMode === "shape" && (
                  <button
                    type="button"
                    className="pbi-link-button"
                    onClick={() => setShapePickerOpen(true)}
                  >
                    Pilih bentuk dan rasio
                  </button>
                )}
              </InspectorSection>

              <InspectorSection id="image.corners" title="Corner radius" defaultOpen={false}>
                <BorderRadiusControl props={props} onChange={onPropsChange} />
              </InspectorSection>

              <InspectorSection
                id="image.effects"
                title="Image Effect"
                summary={
                  [props.overlay === true ? "Overlay" : "", props.lightbox === true ? "Lightbox" : ""]
                    .filter(Boolean)
                    .join(", ") || undefined
                }
              >
                <ControlRow label="Effect">
                  <SelectControl
                    aria-label="Effect"
                    value={stringProp(props, "imageEffect", "none")}
                    onChange={(event) => onPropsChange({ imageEffect: event.target.value })}
                  >
                    <option value="none">Original</option>
                    <option value="grayscale">Black &amp; white</option>
                    <option value="warm">Warm</option>
                    <option value="contrast">Contrast</option>
                  </SelectControl>
                </ControlRow>
                <ToggleRow
                  label="Overlay"
                  checked={props.overlay === true}
                  onChange={(checked) => onPropsChange({ overlay: checked })}
                />
                <ToggleRow
                  label="Lightbox"
                  checked={props.lightbox === true}
                  onChange={(checked) => onPropsChange({ lightbox: checked })}
                />
              </InspectorSection>

              <InspectorSection id="image.transform" title="Transform" defaultOpen={false}>
                <NumberField
                  label="Opasitas"
                  rowLabel="Opasitas"
                  value={boundedNumberProp(props, "opacity", 100, 0, 100)}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(value) => onPropsChange({ opacity: value })}
                />
                <NumberField
                  label="Rotasi"
                  rowLabel="Rotasi"
                  value={boundedNumberProp(props, "rotation", 0, -180, 180)}
                  min={-180}
                  max={180}
                  unit="°"
                  onChange={(value) => onPropsChange({ rotation: value })}
                />
                <NumberField
                  label="Skala"
                  rowLabel="Skala"
                  value={boundedNumberProp(props, "scale", 100, 25, 200)}
                  min={25}
                  max={200}
                  unit="%"
                  onChange={(value) => onPropsChange({ scale: value })}
                />
              </InspectorSection>
            </div>
          ))}

        {activeTab === "animation" && (
          <div className="page-builder-image-design pbi-flush">
            <InspectorSection id="image.entrance" title="Entrance animation">
              <ControlRow label="Entrance">
                <SelectControl
                  aria-label="Entrance"
                  value={stringProp(props, "animation", "none")}
                  onChange={(event) => onPropsChange({ animation: event.target.value })}
                >
                  <option value="none">None</option>
                  <option value="fade">Fade</option>
                  <option value="rise">Rise</option>
                  <option value="zoom">Zoom</option>
                </SelectControl>
              </ControlRow>
              <NumberField
                label="Durasi animasi"
                rowLabel="Durasi"
                value={boundedNumberProp(props, "animationDuration", 600, 100, 3000) / 1000}
                min={0.1}
                max={3}
                step={0.1}
                unit="s"
                onChange={(seconds) => onPropsChange({ animationDuration: Math.round(seconds * 1000) })}
              />
            </InspectorSection>
          </div>
        )}
      </div>
      {!(activeTab === "design" && shapePickerOpen) && (
        <button
          type="button"
          className="page-builder-image-inspector-delete"
          onClick={onDelete}
        >
          <Trash2 size={14} /> Hapus blok gambar
        </button>
      )}
    </aside>
  );
}


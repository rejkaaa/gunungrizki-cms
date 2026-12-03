import { SelectControl } from "@/components/ui/SelectControl";
import { useState } from "react";
import { ArrowLeft, Image as ImageIcon, Trash2, X } from "lucide-react";
import type { PageBlockProps, PageBuilderBlock } from "@/features/pages/page-layout";
import { BorderRadiusControl, IMAGE_ASPECT_RATIOS, IMAGE_SHAPE_OPTIONS, boundedNumberProp, imageShapeClipPath, mediaProp, stringProp } from "./block-utils";

export type ImageInspectorTab = "content" | "design" | "animation";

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
      aria-label="Pengaturan gambar"
    >
      {activeTab === "design" && shapePickerOpen ? (
        <div className="page-builder-image-shape-header">
          <button type="button" onClick={() => setShapePickerOpen(false)}>
            <ArrowLeft size={15} /> Back
          </button>
          <span>Shape</span>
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
        <div className="page-builder-image-inspector-tabs" role="tablist">
          {(
            [
              ["content", "Content"],
              ["design", "Design"],
              ["animation", "Animation"],
            ] as [ImageInspectorTab, string][]
          ).map(([tab, label]) => (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              key={tab}
              onClick={() => onTabChange(tab)}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            className="page-builder-image-inspector-close"
            aria-label="Tutup pengaturan gambar"
            onClick={onClose}
          >
            <X size={15} />
          </button>
        </div>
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
                placeholder="Deskripsikan gambar"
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
                aria-label="Rasio bentuk"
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
                aria-label="Bentuk gambar"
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
            <div className="page-builder-image-design">
              <div className="page-builder-image-mode" aria-label="Mode gambar">
                {(
                  [
                    ["fit", "Fit"],
                    ["fill", "Fill"],
                    ["shape", "Shape"],
                  ] as ["fit" | "fill" | "shape", string][]
                ).map(([mode, label]) => (
                  <button
                    type="button"
                    key={mode}
                    aria-pressed={imageMode === mode}
                    onClick={() => {
                      setImageMode(mode);
                      if (mode === "shape") setShapePickerOpen(true);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <details className="page-builder-inspector-disclosure">
                <summary>Radius sudut</summary>
                <BorderRadiusControl props={props} onChange={onPropsChange} />
              </details>

              <details className="page-builder-inspector-disclosure">
                <summary>Image Effect</summary>
                <label>
                  Effect
                  <SelectControl
                    value={stringProp(props, "imageEffect", "none")}
                    onChange={(event) =>
                      onPropsChange({ imageEffect: event.target.value })
                    }
                  >
                    <option value="none">Original</option>
                    <option value="grayscale">Black &amp; white</option>
                    <option value="warm">Warm</option>
                    <option value="contrast">Contrast</option>
                  </SelectControl>
                </label>
              </details>

              <label className="page-builder-image-toggle">
                <span>Overlay</span>
                <input
                  type="checkbox"
                  checked={props.overlay === true}
                  onChange={(event) =>
                    onPropsChange({ overlay: event.target.checked })
                  }
                />
                <span
                  className="page-builder-toggle-track"
                  aria-hidden="true"
                />
              </label>
              <label className="page-builder-image-toggle">
                <span>Lightbox</span>
                <input
                  type="checkbox"
                  checked={props.lightbox === true}
                  onChange={(event) =>
                    onPropsChange({ lightbox: event.target.checked })
                  }
                />
                <span
                  className="page-builder-toggle-track"
                  aria-hidden="true"
                />
              </label>

              <div className="page-builder-image-transforms-heading">
                <span>Transforms</span>
                <span aria-hidden="true">···</span>
              </div>
              <div className="page-builder-image-transforms">
                <label>
                  Opacity
                  <span className="page-builder-image-unit-input">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={boundedNumberProp(props, "opacity", 100, 0, 100)}
                      onChange={(event) =>
                        onPropsChange({
                          opacity: Number(event.target.value) || 0,
                        })
                      }
                    />
                    <span>%</span>
                  </span>
                </label>
                <label>
                  Rotate
                  <span className="page-builder-image-unit-input">
                    <input
                      type="number"
                      min={-180}
                      max={180}
                      value={boundedNumberProp(props, "rotation", 0, -180, 180)}
                      onChange={(event) =>
                        onPropsChange({
                          rotation: Number(event.target.value) || 0,
                        })
                      }
                    />
                    <span>°</span>
                  </span>
                </label>
                <label>
                  Scale
                  <span className="page-builder-image-unit-input">
                    <input
                      type="number"
                      min={25}
                      max={200}
                      value={boundedNumberProp(props, "scale", 100, 25, 200)}
                      onChange={(event) =>
                        onPropsChange({
                          scale: Number(event.target.value) || 100,
                        })
                      }
                    />
                    <span>%</span>
                  </span>
                </label>
              </div>
            </div>
          ))}

        {activeTab === "animation" && (
          <div className="page-builder-inspector-fields">
            <label>
              Entrance
              <SelectControl
                value={stringProp(props, "animation", "none")}
                onChange={(event) =>
                  onPropsChange({ animation: event.target.value })
                }
              >
                <option value="none">None</option>
                <option value="fade">Fade</option>
                <option value="rise">Rise</option>
                <option value="zoom">Zoom</option>
              </SelectControl>
            </label>
            <label>
              Duration
              <span className="page-builder-image-unit-input">
                <input
                  type="number"
                  min={0.1}
                  max={3}
                  step={0.1}
                  value={
                    boundedNumberProp(
                      props,
                      "animationDuration",
                      600,
                      100,
                      3000,
                    ) / 1000
                  }
                  onChange={(event) =>
                    onPropsChange({
                      animationDuration: Math.max(
                        100,
                        Math.min(
                          3000,
                          Math.round(Number(event.target.value) * 1000 || 600),
                        ),
                      ),
                    })
                  }
                />
                <span>s</span>
              </span>
            </label>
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


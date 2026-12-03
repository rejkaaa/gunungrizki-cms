import { SelectControl } from "@/components/ui/SelectControl";
import { useEffect, useState } from "react";
import { Trash2, X } from "lucide-react";
import type { PageBlockProps, PageBuilderBlock } from "@/features/pages/page-layout";
import { BorderRadiusControl, boundedNumberProp, stringProp } from "./block-utils";

export type ButtonInspectorTab = "content" | "design" | "animation";

export function PageButtonInspector({
  block,
  activeTab,
  onTabChange,
  onPropsChange,
  onDelete,
  onClose,
}: {
  block: PageBuilderBlock;
  activeTab: ButtonInspectorTab;
  onTabChange: (tab: ButtonInspectorTab) => void;
  onPropsChange: (props: PageBlockProps) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const props = block.props;
  const fontSize = boundedNumberProp(props, "fontSize", 12, 8, 48);
  const [fontSizeInput, setFontSizeInput] = useState(String(fontSize));

  useEffect(() => {
    setFontSizeInput(String(fontSize));
  }, [fontSize]);

  return (
    <aside
      className="page-builder-image-inspector page-builder-button-inspector"
      role="dialog"
      aria-label="Pengaturan tombol"
    >
      <div className="page-builder-image-inspector-tabs" role="tablist">
        {(
          [
            ["content", "Content"],
            ["design", "Design"],
            ["animation", "Animation"],
          ] as [ButtonInspectorTab, string][]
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
          aria-label="Tutup pengaturan tombol"
          onClick={onClose}
        >
          <X size={15} />
        </button>
      </div>

      <div className="page-builder-image-inspector-body">
        {activeTab === "content" && (
          <div className="page-builder-inspector-fields">
            <label>
              Button
              <input
                value={stringProp(props, "label")}
                onChange={(event) =>
                  onPropsChange({ label: event.target.value })
                }
                placeholder="Contoh: Pelajari lebih lanjut"
              />
            </label>
            <label>
              Link
              <input
                type="text"
                value={stringProp(props, "href")}
                onChange={(event) =>
                  onPropsChange({ href: event.target.value })
                }
                placeholder="https:// atau /alamat"
              />
              <small>Gunakan alamat halaman, URL, email, atau telepon.</small>
            </label>
          </div>
        )}

        {activeTab === "design" && (
          <div className="page-builder-button-design">
            <label className="page-builder-button-style-label">
              Button style
              <span className="page-builder-button-style-control">
                <span
                  className={`page-builder-button-style-swatch is-${stringProp(props, "buttonStyle", "primary")}`}
                  aria-hidden="true"
                >
                  Aa
                </span>
                <SelectControl
                  aria-label="Gaya tombol"
                  value={stringProp(props, "buttonStyle", "primary")}
                  onChange={(event) =>
                    onPropsChange({ buttonStyle: event.target.value })
                  }
                >
                  <option value="primary">Primary Button</option>
                  <option value="secondary">Secondary Button</option>
                  <option value="outline">Outline Button</option>
                  <option value="text">Text Button</option>
                </SelectControl>
              </span>
            </label>

            <div className="page-builder-inspector-fields">
              <label>
                Font size
                <span className="page-builder-image-unit-input">
                  <input
                    type="number"
                    min={8}
                    max={48}
                    value={fontSizeInput}
                    onChange={(event) => {
                      const rawValue = event.target.value;
                      setFontSizeInput(rawValue);
                      if (!rawValue.trim()) return;
                      const value = Number(rawValue);
                      if (
                        Number.isInteger(value) &&
                        value >= 8 &&
                        value <= 48
                      ) {
                        onPropsChange({ fontSize: value });
                      }
                    }}
                    onBlur={() => {
                      const parsedValue = Number(fontSizeInput);
                      const nextFontSize = fontSizeInput.trim()
                        ? Number.isFinite(parsedValue)
                          ? Math.max(8, Math.min(48, Math.round(parsedValue)))
                          : fontSize
                        : fontSize;
                      setFontSizeInput(String(nextFontSize));
                      if (nextFontSize !== fontSize) {
                        onPropsChange({ fontSize: nextFontSize });
                      }
                    }}
                  />
                  <span>px</span>
                </span>
              </label>
            </div>

            <div className="page-builder-button-layout-row">
              <span>Layout</span>
              <div role="group" aria-label="Layout tombol">
                {(["fit", "fill"] as const).map((layout) => (
                  <button
                    type="button"
                    key={layout}
                    aria-pressed={
                      stringProp(props, "buttonLayout", "fill") === layout
                    }
                    onClick={() => onPropsChange({ buttonLayout: layout })}
                  >
                    {layout === "fit" ? "Fit" : "Fill"}
                  </button>
                ))}
              </div>
            </div>

            <details className="page-builder-inspector-disclosure page-builder-button-corners">
              <summary>Radius sudut</summary>
              <BorderRadiusControl props={props} onChange={onPropsChange} />
            </details>

            <div className="page-builder-image-transforms-heading">
              <span>Transforms</span>
              <span aria-hidden="true">···</span>
            </div>
            <div className="page-builder-image-transforms page-builder-button-transforms">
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
              <div className="page-builder-button-scale-row">
                <span>Scale</span>
                {(["scaleX", "scaleY"] as const).map((key, index) => (
                  <label className="page-builder-image-unit-input" key={key}>
                    <input
                      type="number"
                      min={25}
                      max={200}
                      value={boundedNumberProp(props, key, 100, 25, 200)}
                      aria-label={`Skala ${index === 0 ? "X" : "Y"}`}
                      onChange={(event) =>
                        onPropsChange({
                          [key]: Number(event.target.value) || 100,
                        })
                      }
                    />
                    <span>{index === 0 ? "X" : "Y"}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}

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

      <button
        type="button"
        className="page-builder-image-inspector-delete"
        onClick={onDelete}
      >
        <Trash2 size={14} /> Delete Button
      </button>
    </aside>
  );
}


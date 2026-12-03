import { SelectControl } from "@/components/ui/SelectControl";
import { X } from "lucide-react";
import type { PageBlockProps, PageBuilderBlock } from "@/features/pages/page-layout";
import { BorderRadiusControl, TEXT_BLEND_MODES, boundedNumberProp, stringProp } from "./block-utils";

export type TextInspectorTab = "design" | "animation";

export function PageTextInspector({
  block,
  activeTab,
  onTabChange,
  onPropsChange,
  onClose,
}: {
  block: PageBuilderBlock;
  activeTab: TextInspectorTab;
  onTabChange: (tab: TextInspectorTab) => void;
  onPropsChange: (props: PageBlockProps) => void;
  onClose: () => void;
}) {
  const props = block.props;
  const updateNumber = (
    key: string,
    rawValue: string,
    min: number,
    max: number,
  ) => {
    const parsed = Number(rawValue);
    const value = Number.isFinite(parsed) ? Math.round(parsed) : min;
    onPropsChange({ [key]: Math.max(min, Math.min(max, value)) });
  };

  const transformPairs = [
    { label: "Skala", x: "scaleX", y: "scaleY", min: 25, max: 200, unit: "%" },
    {
      label: "Geser",
      x: "offsetX",
      y: "offsetY",
      min: -500,
      max: 500,
      unit: "px",
    },
    { label: "Skew", x: "skewX", y: "skewY", min: -80, max: 80, unit: "°" },
  ];

  return (
    <aside
      className="page-builder-image-inspector page-builder-text-inspector"
      role="dialog"
      aria-label="Pengaturan desain teks"
    >
      <div className="page-builder-image-inspector-tabs" role="tablist">
        {(
          [
            ["design", "Desain"],
            ["animation", "Animasi"],
          ] as [TextInspectorTab, string][]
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
          aria-label="Tutup pengaturan teks"
          onClick={onClose}
        >
          <X size={15} />
        </button>
      </div>

      <div className="page-builder-image-inspector-body">
        {activeTab === "design" && (
          <div className="page-builder-text-design">
            <section className="page-builder-text-section">
              <h3>Latar &amp; sudut</h3>
            <label className="page-builder-image-toggle">
              <span>Latar belakang</span>
              <input
                type="checkbox"
                checked={props.backgroundEnabled === true}
                onChange={(event) =>
                  onPropsChange({ backgroundEnabled: event.target.checked })
                }
              />
              <span className="page-builder-toggle-track" aria-hidden="true" />
            </label>
            {props.backgroundEnabled === true && (
              <label className="page-builder-text-color-row">
                Warna latar
                  <span className="page-builder-text-color-control">
                <input
                  type="color"
                  value={stringProp(props, "backgroundColor", "#ffffff")}
                  onChange={(event) =>
                    onPropsChange({ backgroundColor: event.target.value })
                  }
                />
                <code>{stringProp(props, "backgroundColor", "#ffffff")}</code>
                  </span>
              </label>
            )}

            <details className="page-builder-inspector-disclosure">
              <summary>Radius sudut</summary>
              <BorderRadiusControl props={props} onChange={onPropsChange} />
            </details>
            </section>

            <section className="page-builder-text-section">
              <h3>Garis tepi</h3>
            <div className="page-builder-text-stroke-row">
              <span>Gaya garis</span>
              <div role="group" aria-label="Gaya garis tepi">
                {(
                  [
                    ["none", "Ø", "None"],
                    ["solid", "—", "Solid"],
                    ["dashed", "┄", "Dashed"],
                  ] as [string, string, string][]
                ).map(([style, icon]) => (
                  <button
                    type="button"
                    key={style}
                    title={
                      style === "none"
                        ? "Tanpa garis tepi"
                        : style === "solid"
                          ? "Garis penuh"
                          : "Garis putus-putus"
                    }
                    aria-label={
                      style === "none"
                        ? "Tanpa garis tepi"
                        : style === "solid"
                          ? "Garis penuh"
                          : "Garis putus-putus"
                    }
                    className={`page-builder-text-stroke-button is-${style}`}
                    aria-pressed={
                      stringProp(props, "strokeStyle", "none") === style
                    }
                    onClick={() => onPropsChange({ strokeStyle: style })}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>
            {stringProp(props, "strokeStyle", "none") !== "none" && (
              <div className="page-builder-text-stroke-options">
                <label className="page-builder-text-color-row">
                  Warna garis
                  <span className="page-builder-text-color-control">
                  <input
                    type="color"
                    value={stringProp(props, "strokeColor", "#263238")}
                    onChange={(event) =>
                      onPropsChange({ strokeColor: event.target.value })
                    }
                  />
                  <code>{stringProp(props, "strokeColor", "#263238")}</code>
                  </span>
                </label>
                <label className="page-builder-text-unit-row">
                  Ketebalan
                  <span className="page-builder-image-unit-input">
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={boundedNumberProp(props, "strokeWidth", 1, 0, 20)}
                      onChange={(event) =>
                        updateNumber("strokeWidth", event.target.value, 0, 20)
                      }
                    />
                    <span>px</span>
                  </span>
                </label>
              </div>
            )}

            </section>

            <section className="page-builder-text-section">
              <h3>Efek</h3>
            <label className="page-builder-text-blend-row">
              Mode baur
              <SelectControl
                value={stringProp(props, "blendMode", "normal")}
                onChange={(event) =>
                  onPropsChange({ blendMode: event.target.value })
                }
              >
                {TEXT_BLEND_MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {mode
                      .replaceAll("-", " ")
                      .replace(/\b\w/g, (letter) => letter.toUpperCase())}
                  </option>
                ))}
              </SelectControl>
            </label>

            <label className="page-builder-image-toggle">
              <span>Buramkan teks</span>
              <input
                type="checkbox"
                checked={props.blurEnabled === true}
                onChange={(event) =>
                  onPropsChange({ blurEnabled: event.target.checked })
                }
              />
              <span className="page-builder-toggle-track" aria-hidden="true" />
            </label>
            {props.blurEnabled === true && (
              <label className="page-builder-text-unit-row">
                Intensitas buram
                <span className="page-builder-image-unit-input">
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={boundedNumberProp(props, "blurRadius", 4, 0, 40)}
                    onChange={(event) =>
                      updateNumber("blurRadius", event.target.value, 0, 40)
                    }
                  />
                  <span>px</span>
                </span>
              </label>
            )}

            </section>

            <section className="page-builder-text-section">
              <h3>Transformasi</h3>
            <div className="page-builder-image-transforms-heading">
              <span>Transforms</span>
              <span aria-hidden="true">···</span>
            </div>
            <div className="page-builder-image-transforms page-builder-text-transforms">
              <label>
                Opasitas
                <span className="page-builder-image-unit-input">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={boundedNumberProp(props, "opacity", 100, 0, 100)}
                    onChange={(event) =>
                      updateNumber("opacity", event.target.value, 0, 100)
                    }
                  />
                  <span>%</span>
                </span>
              </label>
              <label>
                Rotasi
                <span className="page-builder-image-unit-input">
                  <input
                    type="number"
                    min={-180}
                    max={180}
                    value={boundedNumberProp(props, "rotation", 0, -180, 180)}
                    onChange={(event) =>
                      updateNumber("rotation", event.target.value, -180, 180)
                    }
                  />
                  <span>°</span>
                </span>
              </label>
              {transformPairs.map(({ label, x, y, min, max, unit }) => (
                <div className="page-builder-text-transform-pair" key={label}>
                  <span>{label === "Skew" ? "Miring" : label}</span>
                  {[x, y].map((key, index) => (
                    <label className="page-builder-image-unit-input" key={key}>
                      <input
                        type="number"
                        min={min}
                        max={max}
                        value={boundedNumberProp(
                          props,
                          key,
                          label === "Skala" ? 100 : 0,
                          min,
                          max,
                        )}
                        aria-label={`${label === "Skew" ? "Miring" : label} ${index === 0 ? "X" : "Y"}`}
                        onChange={(event) =>
                          updateNumber(key, event.target.value, min, max)
                        }
                      />
                      <span>{label === "Skew" ? "°" : unit}</span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
            </section>
          </div>
        )}

        {activeTab === "animation" && (
          <div className="page-builder-text-design">
            <section className="page-builder-text-section">
              <h3>Animasi masuk</h3>
            <label>
              Gaya animasi
              <SelectControl
                value={stringProp(props, "animation", "none")}
                onChange={(event) =>
                  onPropsChange({ animation: event.target.value })
                }
              >
                <option value="none">Tidak ada</option>
                <option value="fade">Memudar</option>
                <option value="rise">Naik</option>
                <option value="zoom">Zoom</option>
              </SelectControl>
            </label>
            <label>
              Durasi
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
            </section>
          </div>
        )}
      </div>
    </aside>
  );
}


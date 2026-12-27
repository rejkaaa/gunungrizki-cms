import { InspectorTabs } from "./InspectorTabs";
import { SelectControl } from "@/components/ui/SelectControl";
import { Trash2, X } from "lucide-react";
import type { PageBlockProps, PageBuilderBlock } from "@/features/pages/page-layout";
import { BorderRadiusControl, boundedNumberProp, stringProp } from "./block-utils";
import { ControlRow, NumberField, PairRow, Segmented } from "./typography-controls";
import { InspectorSection } from "./InspectorSection";

export type ButtonInspectorTab = "content" | "design" | "animation";

const BUTTON_TABS = [
  ["content", "Content"],
  ["design", "Design"],
  ["animation", "Animation"],
] as const;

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
  const num = (key: string, fallback: number, min: number, max: number) =>
    boundedNumberProp(props, key, fallback, min, max);
  const buttonStyle = stringProp(props, "buttonStyle", "primary");

  return (
    <aside
      className="page-builder-image-inspector page-builder-button-inspector"
      role="dialog"
      aria-label="Button settings"
    >
      <InspectorTabs
        label="Button settings"
        tabs={BUTTON_TABS}
        value={activeTab}
        onChange={onTabChange}
        trailing={
          <button
            type="button"
            className="page-builder-image-inspector-close"
            aria-label="Tutup pengaturan tombol"
            onClick={onClose}
          >
            <X size={15} />
          </button>
        }
      />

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
                placeholder="e.g. Learn more"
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
                placeholder="https:// or /path"
              />
              <small>Gunakan alamat halaman, URL, email, atau telepon.</small>
            </label>
          </div>
        )}

        {activeTab === "design" && (
          <div className="page-builder-button-design pbi-flush">
            <InspectorSection id="button.style" title="Style" summary={buttonStyle}>
              <ControlRow label="Button style">
                <SelectControl
                  aria-label="Button style"
                  value={buttonStyle}
                  onChange={(event) => onPropsChange({ buttonStyle: event.target.value })}
                >
                  <option value="primary">Primary Button</option>
                  <option value="secondary">Secondary Button</option>
                  <option value="outline">Outline Button</option>
                  <option value="text">Text Button</option>
                </SelectControl>
              </ControlRow>
              <NumberField
                label="Ukuran font"
                rowLabel="Ukuran font"
                value={num("fontSize", 12, 8, 48)}
                min={8}
                max={48}
                unit="px"
                onChange={(value) => onPropsChange({ fontSize: value })}
              />
              <ControlRow label="Layout">
                <Segmented
                  label="Button layout"
                  value={stringProp(props, "buttonLayout", "fill") === "fit" ? "fit" : "fill"}
                  options={[
                    { value: "fit", title: "Fit", label: "Fit" },
                    { value: "fill", title: "Fill", label: "Fill" },
                  ]}
                  onChange={(value) => onPropsChange({ buttonLayout: value })}
                />
              </ControlRow>
            </InspectorSection>

            <InspectorSection id="button.corners" title="Corner radius" defaultOpen={false}>
              <BorderRadiusControl props={props} onChange={onPropsChange} />
            </InspectorSection>

            <InspectorSection id="button.transform" title="Transform" defaultOpen={false}>
              <NumberField
                label="Opasitas"
                rowLabel="Opasitas"
                value={num("opacity", 100, 0, 100)}
                min={0}
                max={100}
                unit="%"
                onChange={(value) => onPropsChange({ opacity: value })}
              />
              <NumberField
                label="Rotasi"
                rowLabel="Rotasi"
                value={num("rotation", 0, -180, 180)}
                min={-180}
                max={180}
                unit="°"
                onChange={(value) => onPropsChange({ rotation: value })}
              />
              <PairRow label="Skala">
                {(["scaleX", "scaleY"] as const).map((key, index) => (
                  <NumberField
                    key={key}
                    label={`Skala ${index === 0 ? "X" : "Y"}`}
                    prefix={index === 0 ? "X" : "Y"}
                    value={num(key, 100, 25, 200)}
                    min={25}
                    max={200}
                    unit="%"
                    onChange={(value) => onPropsChange({ [key]: value })}
                  />
                ))}
              </PairRow>
            </InspectorSection>
          </div>
        )}

        {activeTab === "animation" && (
          <div className="page-builder-button-design pbi-flush">
            <InspectorSection id="button.entrance" title="Entrance animation">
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
                value={num("animationDuration", 600, 100, 3000) / 1000}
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


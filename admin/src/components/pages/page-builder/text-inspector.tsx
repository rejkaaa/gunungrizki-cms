import { InspectorTabs } from "./InspectorTabs";
import { SelectControl } from "@/components/ui/SelectControl";
import { X } from "lucide-react";
import type { PageBlockProps, PageBuilderBlock } from "@/features/pages/page-layout";
import { BorderRadiusControl, TEXT_BLEND_MODES, boundedNumberProp, optionalNumberProp, stringProp } from "./block-utils";
import { ColorRow, ControlRow, NumberField, PairRow, Segmented, ToggleRow } from "./typography-controls";
import { InspectorSection } from "./InspectorSection";
import { BASE_SIZE_PX, FONT_FAMILIES, FONT_SIZE_PRESETS } from "./typography-options";

export type TextInspectorTab = "design" | "animation";

const TEXT_TABS = [
  ["design", "Design"],
  ["animation", "Animation"],
] as const;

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
  const num = (key: string, fallback: number, min: number, max: number) =>
    boundedNumberProp(props, key, fallback, min, max);
  const strokeStyle = stringProp(props, "strokeStyle", "none");
  const blendLabel = (mode: string) =>
    mode.replaceAll("-", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

  const transformPairs = [
    { label: "Skala", x: "scaleX", y: "scaleY", min: 25, max: 200, unit: "%", fallback: 100 },
    { label: "Geser", x: "offsetX", y: "offsetY", min: -500, max: 500, unit: "px", fallback: 0 },
    { label: "Miring", x: "skewX", y: "skewY", min: -80, max: 80, unit: "°", fallback: 0 },
  ];

  return (
    <aside
      className="page-builder-image-inspector page-builder-text-inspector"
      role="dialog"
      aria-label="Text settings"
    >
      <InspectorTabs
        label="Text settings"
        tabs={TEXT_TABS}
        value={activeTab}
        onChange={onTabChange}
        trailing={
          <button
            type="button"
            className="page-builder-image-inspector-close"
            aria-label="Tutup pengaturan teks"
            onClick={onClose}
          >
            <X size={15} />
          </button>
        }
      />

      <div className="page-builder-image-inspector-body">
        {activeTab === "design" && (
          <div className="page-builder-text-design">
            <InspectorSection
              id="text.typography"
              title="Typography"
              summary={`${optionalNumberProp(props, "fontSize", 8, 200) ?? BASE_SIZE_PX[stringProp(props, "size", "medium")] ?? 16}px`}
            >
              <ControlRow label="Font">
                <SelectControl
                  aria-label="Font"
                  value={stringProp(props, "fontFamily", "")}
                  onChange={(event) => onPropsChange({ fontFamily: event.target.value || undefined })}
                >
                  <option value="">Font situs</option>
                  {FONT_FAMILIES.map((font) => (
                    <option key={font.id} value={font.id}>
                      {font.label}
                    </option>
                  ))}
                </SelectControl>
              </ControlRow>
              <NumberField
                label="Ukuran"
                rowLabel="Ukuran"
                value={optionalNumberProp(props, "fontSize", 8, 200)}
                placeholder={String(BASE_SIZE_PX[stringProp(props, "size", "medium")] ?? 16)}
                min={8}
                max={200}
                unit="px"
                presets={FONT_SIZE_PRESETS}
                resetLabel="Bawaan"
                onChange={(value) => onPropsChange({ fontSize: value })}
                onReset={() => onPropsChange({ fontSize: undefined })}
              />
              <NumberField
                label="Tinggi baris"
                rowLabel="Tinggi baris"
                value={optionalNumberProp(props, "lineHeight", 80, 250)}
                placeholder="155"
                min={80}
                max={250}
                unit="%"
                presets={[100, 120, 140, 160, 180, 200]}
                resetLabel="Bawaan"
                onChange={(value) => onPropsChange({ lineHeight: value })}
                onReset={() => onPropsChange({ lineHeight: undefined })}
              />
              <NumberField
                label="Spasi huruf"
                rowLabel="Spasi huruf"
                value={optionalNumberProp(props, "letterSpacing", -10, 50)}
                placeholder="0"
                min={-10}
                max={50}
                unit="%"
                resetLabel="Bawaan"
                onChange={(value) => onPropsChange({ letterSpacing: value })}
                onReset={() => onPropsChange({ letterSpacing: undefined })}
              />
              <p className="pbi-note">
                Berlaku untuk seluruh blok. Judul punya ukuran sendiri; ubah ukuran judul dengan
                memblok teksnya lalu memakai kolom Aa di toolbar.
              </p>
            </InspectorSection>

            <InspectorSection
              id="text.background"
              title="Background & corners"
              summary={props.backgroundEnabled === true ? "Latar aktif" : undefined}
            >
              <ToggleRow
                label="Latar"
                checked={props.backgroundEnabled === true}
                onChange={(checked) => onPropsChange({ backgroundEnabled: checked })}
              />
              {props.backgroundEnabled === true && (
                <ColorRow
                  label="Warna latar"
                  value={stringProp(props, "backgroundColor", "#ffffff")}
                  onChange={(value) => onPropsChange({ backgroundColor: value })}
                />
              )}
              <BorderRadiusControl props={props} onChange={onPropsChange} />
            </InspectorSection>

            <InspectorSection
              id="text.border"
              title="Border"
              summary={strokeStyle === "none" ? undefined : `${strokeStyle === "solid" ? "Penuh" : "Putus-putus"} ${num("strokeWidth", 1, 0, 20)}px`}
            >
              <Segmented
                label="Gaya garis tepi"
                value={strokeStyle as "none" | "solid" | "dashed"}
                options={[
                  { value: "none", title: "Tanpa garis tepi", label: "Tanpa" },
                  { value: "solid", title: "Garis penuh", label: "Penuh" },
                  { value: "dashed", title: "Garis putus-putus", label: "Putus" },
                ]}
                onChange={(value) => onPropsChange({ strokeStyle: value })}
              />
              {strokeStyle !== "none" && (
                <>
                  <ColorRow
                    label="Warna garis"
                    value={stringProp(props, "strokeColor", "#263238")}
                    onChange={(value) => onPropsChange({ strokeColor: value })}
                  />
                  <NumberField
                    label="Ketebalan"
                    rowLabel="Ketebalan"
                    value={num("strokeWidth", 1, 0, 20)}
                    min={0}
                    max={20}
                    unit="px"
                    onChange={(value) => onPropsChange({ strokeWidth: value })}
                  />
                </>
              )}
            </InspectorSection>

            <InspectorSection
              id="text.effects"
              title="Effects"
              defaultOpen={false}
              summary={props.blurEnabled === true ? "Buram aktif" : blendLabel(stringProp(props, "blendMode", "normal"))}
            >
              <ControlRow label="Mode baur">
                <SelectControl
                  aria-label="Mode baur"
                  value={stringProp(props, "blendMode", "normal")}
                  onChange={(event) => onPropsChange({ blendMode: event.target.value })}
                >
                  {TEXT_BLEND_MODES.map((mode) => (
                    <option key={mode} value={mode}>
                      {blendLabel(mode)}
                    </option>
                  ))}
                </SelectControl>
              </ControlRow>
              <ToggleRow
                label="Buramkan teks"
                checked={props.blurEnabled === true}
                onChange={(checked) => onPropsChange({ blurEnabled: checked })}
              />
              {props.blurEnabled === true && (
                <NumberField
                  label="Intensitas buram"
                  rowLabel="Intensitas buram"
                  value={num("blurRadius", 4, 0, 40)}
                  min={0}
                  max={40}
                  unit="px"
                  onChange={(value) => onPropsChange({ blurRadius: value })}
                />
              )}
            </InspectorSection>

            <InspectorSection id="text.transform" title="Transform" defaultOpen={false}>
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
              {transformPairs.map(({ label, x, y, min, max, unit, fallback }) => (
                <PairRow label={label} key={label}>
                  {[x, y].map((key, index) => (
                    <NumberField
                      key={key}
                      label={`${label} ${index === 0 ? "X" : "Y"}`}
                      prefix={index === 0 ? "X" : "Y"}
                      value={num(key, fallback, min, max)}
                      min={min}
                      max={max}
                      unit={unit}
                      onChange={(value) => onPropsChange({ [key]: value })}
                    />
                  ))}
                </PairRow>
              ))}
            </InspectorSection>
          </div>
        )}

        {activeTab === "animation" && (
          <div className="page-builder-text-design">
            <InspectorSection id="text.entrance" title="Entrance animation">
              <ControlRow label="Gaya animasi">
                <SelectControl
                  aria-label="Gaya animasi"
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
    </aside>
  );
}

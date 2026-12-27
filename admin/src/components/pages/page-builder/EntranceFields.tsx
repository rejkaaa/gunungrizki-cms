import { SelectControl } from "@/components/ui/SelectControl";
import type { PageBlockProps } from "@/features/pages/page-layout";
import { boundedNumberProp, stringProp } from "./block-utils";
import { ControlRow, NumberField } from "./typography-controls";

/** Jenis blok yang sudah punya kontrol animasi sendiri di inspector-nya. */
const HAS_OWN_ANIMATION = new Set(["text", "image", "button", "spacer"]);

export function hasEntranceFields(component: string) {
  return !HAS_OWN_ANIMATION.has(component);
}

/** Animasi masuk untuk semua blok yang tidak punya inspector animasi sendiri. */
export function EntranceFields({
  props,
  onChange,
}: {
  props: PageBlockProps;
  onChange: (partial: PageBlockProps) => void;
}) {
  const animation = stringProp(props, "animation", "none");
  const duration = boundedNumberProp(props, "animationDuration", 600, 100, 3000);
  return (
    <>
      <ControlRow label="Efek">
        <SelectControl
          aria-label="Efek animasi masuk"
          value={animation}
          onChange={(event) => onChange({ animation: event.target.value })}
        >
          <option value="none">Tanpa animasi</option>
          <option value="fade">Memudar</option>
          <option value="rise">Naik</option>
          <option value="zoom">Perbesar</option>
        </SelectControl>
      </ControlRow>
      {animation !== "none" && (
        <NumberField
          label="Durasi animasi"
          rowLabel="Durasi"
          value={duration / 1000}
          min={0.1}
          max={3}
          step={0.1}
          unit="s"
          onChange={(seconds) => onChange({ animationDuration: Math.round(seconds * 1000) })}
        />
      )}
    </>
  );
}

type Props = {
  viewBox: string;
  /** nilai preserveAspectRatio, mis. "xMaxYMid slice" */
  align: string;
  cx: number;
  cy: number;
  count: number;
  step: number;
  r0: number;
  phase: number;
  sx?: number;
  highlight?: number[];
  className?: string;
};

const wobble = (t: number, p: number) =>
  1 + 0.14 * Math.sin(3 * t + p) + 0.08 * Math.sin(5 * t - p * 1.3) + 0.04 * Math.sin(2 * t + 1.7);

export function ringPath(cx: number, cy: number, r: number, p: number, sx: number) {
  let d = "";
  for (let a = 0; a <= 72; a++) {
    const t = (a / 72) * Math.PI * 2;
    const k = wobble(t, p);
    d += `${a ? "L" : "M"}${(cx + Math.cos(t) * r * sx * k).toFixed(1)} ${(cy + Math.sin(t) * r * k).toFixed(1)}`;
  }
  return `${d}Z`;
}

/** Ilustrasi kontur. Warna garis dari CSS: --rz-ln (garis) dan --rz-hl (sorotan). */
export default function ContourArt({
  viewBox, align, cx, cy, count, step, r0, phase, sx = 1, highlight = [], className,
}: Props) {
  return (
    <svg className={className} viewBox={viewBox} preserveAspectRatio={align} aria-hidden="true" focusable="false">
      <g>
        {Array.from({ length: count }, (_, i) => {
          const hi = highlight.includes(i);
          return (
            <path
              key={i}
              d={ringPath(cx, cy, r0 + i * step, phase + i * 0.33, sx)}
              fill="none"
              strokeWidth={hi ? 2.4 : i % 5 === 4 ? 1.5 : 1}
              opacity={hi ? 0.95 : 0.5}
              style={hi ? { stroke: "var(--rz-hl)" } : undefined}
            />
          );
        })}
      </g>
    </svg>
  );
}

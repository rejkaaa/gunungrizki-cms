import type { ProductCalcType, ProjectionPoint } from "@/lib/produk-calc";
import s from "./Produk.module.css";

type Props = { type: ProductCalcType; points: ProjectionPoint[] };

const LABELS: Record<ProductCalcType, { title: string; description: string }> = {
  TABUNGAN: {
    title: "Perkembangan saldo",
    description: "Saldo awal, setoran bulanan, dan bunga yang dihitung setiap bulan.",
  },
  DEPOSITO: {
    title: "Perkembangan nilai deposito",
    description: "Nilai pokok ditambah bunga berjalan selama tenor.",
  },
  KREDIT: {
    title: "Sisa pokok pinjaman",
    description: "Perkiraan saldo pinjaman setelah pembayaran setiap bulan.",
  },
};

const compactRupiah = (value: number) =>
  `Rp${new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(value)}`;

export default function ProductSimulationChart({ type, points }: Props) {
  if (points.length < 2) return null;

  const maxMonth = points[points.length - 1].month;
  const endValue = points[points.length - 1].value;
  const scaleMax = Math.max(1, ...points.map((point) => point.value)) * 1.08;
  const yFor = (value: number) => 36 - (value / scaleMax) * 32;
  const coordinates = points.map((point, index) => ({
    x: (index / (points.length - 1)) * 100,
    y: yFor(point.value),
  }));
  const line = coordinates.map(({ x, y }, index) => `${index === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
  const area = `${line} L100,36 L0,36 Z`;
  const middleMonth = Math.round(maxMonth / 2);
  const xTicks = [...new Set([0, middleMonth, maxMonth])];
  const { title, description } = LABELS[type];

  return (
    <figure className={s["c-viz"]}>
      <figcaption>
        <h3 className={s["c-chart-heading"]}>{title}</h3>
        <p className={s["c-chart-description"]}>{description}</p>
      </figcaption>
      <div className={s["c-chart-layout"]}>
        <div className={s["c-chart-y"]} aria-hidden="true">
          <span>{compactRupiah(scaleMax)}</span>
          <span>{compactRupiah(scaleMax / 2)}</span>
          <span>{compactRupiah(0)}</span>
        </div>
        <svg
          className={s["c-svg"]}
          viewBox="0 0 100 40"
          preserveAspectRatio="none"
          role="img"
          aria-label={`${title}: mulai ${compactRupiah(points[0].value)}, berakhir ${compactRupiah(endValue)} dalam ${maxMonth} bulan.`}
        >
          <line className={s["c-chart-grid"]} x1="0" y1="4" x2="100" y2="4" />
          <line className={s["c-chart-grid"]} x1="0" y1="20" x2="100" y2="20" />
          <line className={s["c-chart-grid"]} x1="0" y1="36" x2="100" y2="36" />
          <path className={s["c-chart-area"]} d={area} />
          <path className={s["c-chart-line"]} d={line} />
          <circle className={s["c-chart-point"]} cx={coordinates.at(-1)?.x} cy={coordinates.at(-1)?.y} r="1.15" />
        </svg>
      </div>
      <div className={s["c-chart-x"]} aria-hidden="true">
        {xTicks.map((month) => <span key={month}>{month} bulan</span>)}
      </div>
    </figure>
  );
}

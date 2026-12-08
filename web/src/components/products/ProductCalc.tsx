"use client";

import { useId, useState, type CSSProperties } from "react";
import ContourArt from "@/components/illustrations/ContourArt";
import {
  asumsiBungaTahunan,
  rupiah,
  simDeposito,
  simKredit,
  simProjection,
  simTabungan,
  type CreditMethod,
  type ProductCalcType,
} from "@/lib/produk-calc";
import type { BarisBunga, SatuanBunga } from "@/lib/produk-tampil";
import ProductSimulationChart from "./ProductSimulationChart";
import s from "./Produk.module.css";

type Props = {
  type: ProductCalcType;
  interestRate?: string | null;
  rateUnit?: SatuanBunga;
  rates?: BarisBunga[];
  minimumAmount?: string | null;
  amountMax?: string | null;
  tenorMin?: number | null;
  tenorMax?: number | null;
};

const TITLE: Record<ProductCalcType, string> = {
  TABUNGAN: "Berapa saldo tabungan Anda nanti?",
  DEPOSITO: "Berapa bunga deposito Anda?",
  KREDIT: "Berapa angsuran kredit Anda?",
};
const AMOUNT_LABEL: Record<ProductCalcType, string> = {
  TABUNGAN: "Setoran awal",
  DEPOSITO: "Dana yang ditempatkan",
  KREDIT: "Plafon kredit",
};
/** Rentang slider bawaan; dipersempit oleh batas produk bila ada. */
const RANGE: Record<ProductCalcType, { amount: [number, number, number]; tenor: [number, number]; start: { amount: number; tenor: number } }> = {
  TABUNGAN: { amount: [0, 100_000_000, 25_000], tenor: [1, 60], start: { amount: 1_000_000, tenor: 12 } },
  DEPOSITO: { amount: [1_000_000, 500_000_000, 1_000_000], tenor: [1, 12], start: { amount: 10_000_000, tenor: 12 } },
  KREDIT: { amount: [5_000_000, 500_000_000, 1_000_000], tenor: [6, 60], start: { amount: 50_000_000, tenor: 24 } },
};

const num = (v?: string | null) => {
  const n = Number(v);
  return v != null && v !== "" && Number.isFinite(n) ? n : null;
};
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const snap = (v: number, lo: number, step: number) => lo + Math.round((v - lo) / step) * step;
const tenorText = (n: number) => (n >= 12 && n % 12 === 0 ? `${n} bulan · ${n / 12} tahun` : `${n} bulan`);
const pct = (n: number) => `${Number(n.toFixed(2)).toLocaleString("id-ID")}%`;

type SliderProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (n: number) => string;
  onChange: (n: number) => void;
};

function Slider({ label, value, min, max, step, format, onChange }: SliderProps) {
  const id = useId();
  const p = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <div className={s["c-fld"]}>
      <div className={s["c-fh"]}>
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id}>{format(value)}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={max <= min}
        style={{ "--p": `${p}%` } as CSSProperties}
        aria-valuetext={format(value)}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

/**
 * Kalkulator simulasi interaktif. Bunga awal diambil dari data produk dan bisa digeser sebagai
 * asumsi. Hasilnya perkiraan, bukan penawaran resmi.
 */
export default function ProductCalc({ type, interestRate, rateUnit, rates, minimumAmount, amountMax, tenorMin, tenorMax }: Props) {
  const range = RANGE[type];
  const uid = useId();

  const amountLo = Math.max(range.amount[0], num(minimumAmount) ?? 0);
  const amountHi = Math.max(amountLo, Math.min(range.amount[1], num(amountMax) ?? Infinity));
  const step = range.amount[2];
  const tLo = Math.max(1, tenorMin ?? range.tenor[0]);
  const tHi = Math.max(tLo, tenorMax ?? Math.max(range.tenor[1], tLo));

  const fromProduct = asumsiBungaTahunan(type, { interestRate, rateUnit, rates });
  const [rate, setRate] = useState(fromProduct ?? 0);
  const [amount, setAmount] = useState(() => snap(clamp(range.start.amount, amountLo, amountHi), amountLo, step));
  const [monthly, setMonthly] = useState(0);
  const [tenor, setTenor] = useState(() => clamp(range.start.tenor, tLo, tHi));
  const [method, setMethod] = useState<CreditMethod>("flat");

  let label = "";
  let big = "";
  let rows: [string, string][] = [];
  let split: { a: number; b: number; la: string; lb: string };
  if (type === "TABUNGAN") {
    const r = simTabungan(amount, monthly, tenor, rate);
    label = "Perkiraan saldo di akhir jangka waktu";
    big = rupiah(r.total);
    rows = [["Total setoran", rupiah(r.setoran)], ["Perkiraan bunga", rupiah(r.bunga)]];
    split = { a: r.setoran, b: r.bunga, la: "Setoran", lb: "Bunga" };
  } else if (type === "DEPOSITO") {
    const r = simDeposito(amount, tenor, rate);
    label = "Perkiraan bunga di akhir tenor";
    big = rupiah(r.bunga);
    rows = [["Dana pokok", rupiah(amount)], ["Dana di akhir tenor", rupiah(r.total)]];
    split = { a: amount, b: r.bunga, la: "Dana pokok", lb: "Bunga" };
  } else {
    const r = simKredit(amount, tenor, rate, method);
    label = "Perkiraan angsuran per bulan";
    big = rupiah(r.angsuran);
    rows = [["Total bunga", rupiah(r.bunga)], ["Total pembayaran", rupiah(r.total)]];
    split = { a: amount, b: r.bunga, la: "Pokok", lb: "Bunga" };
  }
  const total = split.a + split.b;
  const widthA = total > 0 ? (split.a / total) * 100 : 100;
  const projection = simProjection(type, amount, monthly, tenor, rate, method);
  const unit = rateUnit === "PER_BULAN" && fromProduct != null ? ` (setara ${pct(fromProduct / 12)} per bulan di produk ini)` : "";

  return (
    <section className={s["c-calc"]} aria-labelledby={`${uid}-h`}>
      <ContourArt className={s.pa} viewBox="0 0 600 600" align="xMaxYMin slice" cx={500} cy={110} count={26} step={26} r0={20} phase={1.7} highlight={[8, 16]} />
      <h2 id={`${uid}-h`}>{TITLE[type]}</h2>
      <div className={s["c-cg"]}>
        <div>
          <Slider label={AMOUNT_LABEL[type]} value={amount} min={amountLo} max={amountHi} step={step} format={rupiah} onChange={setAmount} />
          {type === "TABUNGAN" ? (
            <Slider label="Setoran per bulan" value={monthly} min={0} max={10_000_000} step={50_000} format={rupiah} onChange={setMonthly} />
          ) : null}
          <Slider label="Jangka waktu" value={tenor} min={tLo} max={tHi} step={1} format={tenorText} onChange={setTenor} />
          <Slider label="Asumsi bunga per tahun" value={rate} min={0} max={Math.max(30, Math.ceil(rate))} step={0.05} format={pct} onChange={setRate} />
          {type === "KREDIT" ? (
            <div className={s["c-fld"]}>
              <p className={s["c-gl"]}>Metode bunga</p>
              <div className={s["c-opts"]} role="group" aria-label="Metode bunga">
                {(["flat", "anuitas"] as const).map((m) => (
                  <button key={m} type="button" className={s["c-opt"]} aria-pressed={method === m} onClick={() => setMethod(m)}>
                    {m === "flat" ? "Flat" : "Anuitas"}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
        <div className={s["c-cr"]}>
          <p className={s["c-ol"]}>{label}</p>
          <p className={s["c-big"]} aria-live="polite">{rate > 0 ? big : "—"}</p>
          {rate > 0 ? (
            <>
              <dl className={s["c-rows"]}>
                {rows.map(([k, v]) => (
                  <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
                ))}
              </dl>
              <div className={s["c-viz"]}>
                <div className={s["c-split"]} role="img" aria-label={`${split.la} ${rupiah(split.a)}, ${split.lb} ${rupiah(split.b)}`}>
                  <span className={`${s["c-sp"]} ${s.a}`} style={{ width: `${widthA}%` }} />
                  <span className={`${s["c-sp"]} ${s.b}`} style={{ width: `${100 - widthA}%` }} />
                </div>
                <div className={s["c-leg"]}>
                  <span>{split.la} {rupiah(split.a)}</span>
                  <span>{split.lb} {rupiah(split.b)}</span>
                </div>
              </div>
              <ProductSimulationChart type={type} points={projection} />
            </>
          ) : (
            <p className={s["c-chart-empty"]} role="status">Geser “Asumsi bunga per tahun” untuk melihat perkiraan.</p>
          )}
        </div>
      </div>
      <p className={s["c-fn"]}>
        {fromProduct != null
          ? `Bunga awal diambil dari data produk${unit}; geser untuk mencoba asumsi lain. `
          : "Produk ini belum memuat angka bunga tunggal; atur asumsi bunga sendiri. "}
        Simulasi hanya perkiraan, bukan penawaran resmi, dan belum memperhitungkan pajak serta biaya.
      </p>
    </section>
  );
}

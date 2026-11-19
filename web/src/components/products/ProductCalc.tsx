"use client";

import { useId, useState } from "react";
import ContourArt from "@/components/illustrations/ContourArt";
import { parseRate, rupiah, simDeposito, simKredit, simProjection, simTabungan, type CreditMethod, type ProductCalcType } from "@/lib/produk-calc";
import ProductSimulationChart from "./ProductSimulationChart";
import s from "./Produk.module.css";

type Props = { type: ProductCalcType };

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
/** Nilai awal simulasi statis; pengunjung dapat menggantinya. */
const DEFAULTS: Record<ProductCalcType, { amount: number; monthly: number; tenor: number }> = {
  TABUNGAN: { amount: 1_000_000, monthly: 0, tenor: 12 },
  DEPOSITO: { amount: 10_000_000, monthly: 0, tenor: 12 },
  KREDIT: { amount: 10_000_000, monthly: 0, tenor: 12 },
};

/** Kalkulator simulasi statis, tidak mengambil rate, minimum, atau tenor dari CMS. */
export default function ProductCalc({ type }: Props) {
  const defaults = DEFAULTS[type];
  const [rateText, setRateText] = useState("");
  const rate = parseRate(rateText);
  const hasRate = rate != null;
  const [amount, setAmount] = useState(defaults.amount);
  const [monthly, setMonthly] = useState(defaults.monthly);
  const [tenor, setTenor] = useState(defaults.tenor);
  const [method, setMethod] = useState<CreditMethod>("flat");
  const uid = useId();

  const n = Math.max(1, Math.round(tenor));
  const a = Math.max(0, amount);
  let label = "Masukkan asumsi bunga untuk melihat perkiraan";
  let big = "—";
  let rows: [string, string][] = [];
  if (rate != null) {
    if (type === "TABUNGAN") {
      const r = simTabungan(a, Math.max(0, monthly), n, rate);
      label = "Perkiraan saldo di akhir jangka waktu";
      big = rupiah(r.total);
      rows = [["Total setoran", rupiah(r.setoran)], ["Perkiraan bunga", rupiah(r.bunga)]];
    } else if (type === "DEPOSITO") {
      const r = simDeposito(a, n, rate);
      label = "Perkiraan bunga di akhir tenor";
      big = rupiah(r.bunga);
      rows = [["Dana pokok", rupiah(a)], ["Dana di akhir tenor", rupiah(r.total)]];
    } else {
      const r = simKredit(a, n, rate, method);
      label = "Perkiraan angsuran per bulan";
      big = rupiah(r.angsuran);
      rows = [["Total bunga", rupiah(r.bunga)], ["Total pembayaran", rupiah(r.total)]];
    }
  }

  const ratePa = rate == null ? null : Number(rate.toFixed(2)).toLocaleString("id-ID");
  const projection = rate == null ? [] : simProjection(type, a, monthly, n, rate, method);
  const idR = `${uid}-r`, idA = `${uid}-a`, idM = `${uid}-m`, idT = `${uid}-t`;

  return (
    <section className={s["c-calc"]} aria-labelledby={`${uid}-h`}>
      <ContourArt className={s.pa} viewBox="0 0 600 600" align="xMaxYMin slice" cx={500} cy={110} count={26} step={26} r0={20} phase={1.7} highlight={[8, 16]} />
      <h2 id={`${uid}-h`}>{TITLE[type]}</h2>
      <div className={s["c-cg"]}>
        <div>
          <div className={s["c-nf"]}>
            <div className={s["c-fh"]}><label htmlFor={idR}>Bunga asumsi per tahun (%)</label></div>
            <input id={idR} className={s["c-num"]} type="number" inputMode="decimal" min={0} step="0.01" value={rateText} placeholder="Masukkan bunga" onChange={(e) => setRateText(e.target.value)} />
          </div>
          <div className={s["c-nf"]}>
            <div className={s["c-fh"]}><label htmlFor={idA}>{AMOUNT_LABEL[type]}</label></div>
            <input id={idA} className={s["c-num"]} type="number" inputMode="numeric" min={0} step={100000} value={amount || ""} onChange={(e) => setAmount(Number(e.target.value) || 0)} />
          </div>
          {type === "TABUNGAN" ? (
            <div className={s["c-nf"]}>
              <div className={s["c-fh"]}><label htmlFor={idM}>Setoran per bulan</label></div>
              <input id={idM} className={s["c-num"]} type="number" inputMode="numeric" min={0} step={50000} value={monthly || ""} placeholder="0" onChange={(e) => setMonthly(Number(e.target.value) || 0)} />
            </div>
          ) : null}
          <div className={s["c-nf"]}>
            <div className={s["c-fh"]}>
              <label htmlFor={idT}>Jangka waktu</label>
              <output htmlFor={idT}>{n} bulan</output>
            </div>
            <input id={idT} className={s["c-num"]} type="number" inputMode="numeric" min={1} step={1} value={tenor || ""} onChange={(e) => setTenor(Number(e.target.value) || 1)} />
          </div>
          {type === "KREDIT" ? (
            <div className={s["c-nf"]}>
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
          <p className={s["c-big"]} aria-live="polite">{big}</p>
          {hasRate ? (
            <dl className={s["c-rows"]}>
              {rows.map(([k, v]) => (
                <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          ) : null}
          {hasRate ? (
            <ProductSimulationChart type={type} points={projection} />
          ) : (
            <p className={s["c-chart-empty"]} role="status">Grafik simulasi akan muncul setelah bunga asumsi diisi.</p>
          )}
        </div>
      </div>
      <p className={s["c-fn"]}>
        {ratePa == null
          ? "Masukkan bunga asumsi untuk menghitung simulasi."
          : `Simulasi memakai asumsi bunga ${ratePa}% per tahun, bukan suku bunga resmi atau penawaran produk. Hasil belum memperhitungkan pajak dan biaya.`}
      </p>
    </section>
  );
}

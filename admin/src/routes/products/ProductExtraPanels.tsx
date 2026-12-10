import { useId, type ReactNode } from "react";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { SelectControl } from "@/components/ui/SelectControl";
import type { ProductCategorySpecialType } from "@/features/products/useProductCategories";
import {
  METODE_PER_TIPE,
  jenisTabel,
  kurangKalkulator,
  type ProductExtraForm,
} from "@/features/products/productExtra";
import s from "./ProductFormPage.module.css";
import x from "./ProductExtraPanels.module.css";

const rupiah = (v: string) => v.replace(/\D/g, "").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const hanyaDigit = (v: string) => v.replace(/\D/g, "");
const hanyaDesimal = (v: string) => v.replace(/[^\d.]/g, "");

function Campo({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className={s.field}>
      <label className={s.fieldLabel} htmlFor={id}>
        {label}
      </label>
      {children}
      {hint && <small className={s.fieldHint}>{hint}</small>}
    </div>
  );
}

function Rupiah({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className={s.amountField}>
      <span>Rp</span>
      <input
        id={id}
        value={rupiah(value)}
        onChange={(e) => onChange(hanyaDigit(e.target.value))}
        inputMode="numeric"
        placeholder="0"
      />
    </div>
  );
}

function Persen({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className={x.suffix}>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(hanyaDesimal(e.target.value))}
        inputMode="decimal"
        placeholder="0"
      />
      <span aria-hidden="true">%</span>
    </div>
  );
}

function geser<T>(items: T[], index: number, arah: -1 | 1): T[] {
  const tujuan = index + arah;
  if (tujuan < 0 || tujuan >= items.length) return items;
  const baru = [...items];
  [baru[index], baru[tujuan]] = [baru[tujuan], baru[index]];
  return baru;
}

function TombolBaris({
  label,
  index,
  total,
  onMove,
  onRemove,
}: {
  label: string;
  index: number;
  total: number;
  onMove: (arah: -1 | 1) => void;
  onRemove: () => void;
}) {
  return (
    <>
      <button
        type="button"
        className={s.reorderButton}
        disabled={index === 0}
        onClick={() => onMove(-1)}
              title="Move up"
              aria-label={`Move ${label} ${index + 1} up`}
      >
        <ChevronUp size={16} />
      </button>
      <button
        type="button"
        className={s.reorderButton}
        disabled={index === total - 1}
        onClick={() => onMove(1)}
              title="Move down"
              aria-label={`Move ${label} ${index + 1} down`}
      >
        <ChevronDown size={16} />
      </button>
      <button
        type="button"
        className={`${s.reorderButton} ${s.removeButton}`}
        onClick={onRemove}
              title={`Remove ${label}`}
              aria-label={`Remove ${label} ${index + 1}`}
      >
        <Trash2 size={15} />
      </button>
    </>
  );
}

/** Baris spesifikasi bebas (label dan nilai) yang tampil di halaman produk. */
export function ProductSpecsPanel({
  specs,
  onChange,
}: {
  specs: ProductExtraForm["specs"];
  onChange: (specs: ProductExtraForm["specs"]) => void;
}) {
  const ubah = (i: number, bagian: Partial<ProductExtraForm["specs"][number]>) =>
    onChange(specs.map((item, idx) => (idx === i ? { ...item, ...bagian } : item)));

  return (
    <section className={s.panel} aria-labelledby="product-specs-heading">
      <header className={s.panelHeader}>
        <div>
          <h2 id="product-specs-heading" className={s.panelTitle}>Additional specifications</h2>
          <p className={s.panelDescription}>
            Baris bebas untuk hal yang tidak berupa angka, misalnya &quot;Dokumen: Fotokopi KTP&quot;
            atau &quot;Setoran lewat: Teller, transfer&quot;. Setoran minimum, biaya admin, dan jangka waktu
            sudah tampil otomatis dari Informasi produk.
          </p>
        </div>
      </header>
      <div className={s.panelBody}>
        <section className={s.orderedList} aria-label="Additional specifications">
          <div className={s.listHeader}>
            <div>
              <h3 className={s.listTitle}>Specification rows</h3>
              <p className={s.listDescription}>Urutkan sesuai prioritas, maksimal 50 baris.</p>
            </div>
            <button
              type="button"
              className={s.addButton}
              disabled={specs.length >= 50}
              onClick={() => onChange([...specs, { label: "", value: "" }])}
            >
              <Plus size={15} aria-hidden="true" />
              Add row
            </button>
          </div>
          <div className={s.listItems}>
            {specs.length === 0 && <p className={s.listEmpty}>No specifications yet.</p>}
            {specs.map((item, i) => (
              <div key={i} className={x.specRow}>
                <input
                  className={s.listInput}
                  value={item.label}
                  maxLength={80}
                  onChange={(e) => ubah(i, { label: e.target.value })}
                  placeholder="Label"
                  aria-label={`Specification label ${i + 1}`}
                />
                <input
                  className={s.listInput}
                  value={item.value}
                  maxLength={300}
                  onChange={(e) => ubah(i, { value: e.target.value })}
                  placeholder="Value"
                  aria-label={`Specification value ${i + 1}`}
                />
                <TombolBaris
                  label="spesifikasi"
                  index={i}
                  total={specs.length}
                  onMove={(arah) => onChange(geser(specs, i, arah))}
                  onRemove={() => onChange(specs.filter((_, idx) => idx !== i))}
                />
              </div>
            ))}
          </div>
        </section>
      </div>
    </section>
  );
}

type KalkulatorProps = {
  extra: ProductExtraForm;
  onChange: (bagian: Partial<ProductExtraForm>) => void;
  categoryType: ProductCategorySpecialType | null;
  interestRate: string;
  minimumAmount: string;
  tenorMonthsMin: string;
  tenorMonthsMax: string;
};

/** Pengaturan kalkulator simulasi per produk. Kalkulator aktif hanya bila datanya lengkap. */
export function ProductCalculatorPanel({
  extra,
  onChange,
  categoryType,
  interestRate,
  minimumAmount,
  tenorMonthsMin,
  tenorMonthsMax,
}: KalkulatorProps) {
  const uid = useId();
  const id = (nama: string) => `${uid}-${nama}`;
  const metode = categoryType ? METODE_PER_TIPE[categoryType] : [];
  const kind = jenisTabel(categoryType);
  const kurang = kurangKalkulator(
    extra,
    { interestRate, minimumAmount, tenorMonthsMin, tenorMonthsMax },
    categoryType,
  );
  const tabelAktif = extra.rateMode === "TABLE" && kind !== null;

  const pilihMetode = (nilai: string) =>
    onChange({
      calcMethod: nilai as ProductExtraForm["calcMethod"],
      rateUnit: nilai && categoryType !== "KREDIT" ? "PER_TAHUN" : extra.rateUnit,
    });

  const ubahBaris = (i: number, bagian: Partial<ProductExtraForm["rates"][number]>) =>
    onChange({ rates: extra.rates.map((r, idx) => (idx === i ? { ...r, ...bagian } : r)) });

  return (
    <section className={s.panel} aria-labelledby="product-calc-heading">
      <header className={s.panelHeader}>
        <div>
          <h2 id="product-calc-heading" className={s.panelTitle}>Calculator</h2>
          <p className={s.panelDescription}>
            Kalkulator di halaman produk memakai data di bawah ini. Setoran minimum dan tenor diambil
            dari Informasi produk. Tanpa metode hitung, kalkulator tidak tampil.
          </p>
        </div>
      </header>
      <div className={s.panelBody}>
        {!categoryType ? (
          <p className={`${x.status} ${x.statusOff}`} role="status">
              A calculator is available only for Savings, Deposits, and Loans categories.
          </p>
        ) : (
          <>
            <Campo id={id("method")} label="Calculation method">
              <SelectControl
                id={id("method")}
                className={s.select}
                value={extra.calcMethod}
                onChange={(e) => pilihMetode(e.target.value)}
              >
                <option value="">No calculator</option>
                {metode.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </SelectControl>
            </Campo>

            {extra.calcMethod && (
              <>
                {categoryType === "KREDIT" ? (
                  <Campo id={id("unit")} label="Interest rate unit" hint="Bunga kredit pada Informasi produk dibaca per bulan atau per tahun.">
                    <SelectControl
                      id={id("unit")}
                      className={s.select}
                      value={extra.rateUnit}
                      onChange={(e) => onChange({ rateUnit: e.target.value as ProductExtraForm["rateUnit"] })}
                    >
                      <option value="">Select a unit</option>
                      <option value="PER_BULAN">Monthly</option>
                      <option value="PER_TAHUN">Yearly</option>
                    </SelectControl>
                  </Campo>
                ) : null}

                {kind && (
                  <div className={s.field}>
                    <span className={s.fieldLabel} id={id("mode")}>Rate structure</span>
                    <div className={x.segment} role="group" aria-labelledby={id("mode")}>
                      <button type="button" aria-pressed={!tabelAktif} onClick={() => onChange({ rateMode: "SINGLE" })}>
                        Single rate
                      </button>
                      <button type="button" aria-pressed={tabelAktif} onClick={() => onChange({ rateMode: "TABLE" })}>
                        {kind === "SALDO" ? "Tiered by balance" : "By term"}
                      </button>
                    </div>
                    <small className={s.fieldHint}>
                      {tabelAktif
                        ? "Isi tabel di bawah. Kolom Suku bunga di Informasi produk tidak dipakai kalkulator."
                        : "Memakai Suku bunga di Informasi produk."}
                    </small>
                  </div>
                )}

                {tabelAktif && kind && (
                    <section className={s.orderedList} aria-label="Interest rate table">
                    <div className={s.listHeader}>
                      <div>
                        <h3 className={s.listTitle}>{kind === "SALDO" ? "Rates by balance" : "Rates by term"}</h3>
                        <p className={s.listDescription}>
                          {kind === "SALDO"
                            ? "Isi rentang saldo berurutan tanpa tumpang tindih. Baris terakhir boleh tanpa batas atas."
                            : "Satu baris untuk tiap tenor yang ditawarkan."}
                        </p>
                      </div>
                      <button
                        type="button"
                        className={s.addButton}
                        disabled={extra.rates.length >= 30}
                        onClick={() => onChange({ rates: [...extra.rates, { fromValue: "", toValue: "", rate: "" }] })}
                      >
                        <Plus size={15} aria-hidden="true" />
                        Add row
                      </button>
                    </div>
                    <div className={x.rateTable}>
                      {extra.rates.length === 0 && <p className={s.listEmpty}>No rate rows yet.</p>}
                      {extra.rates.map((r, i) => (
                        <div key={i} className={`${x.rateRow} ${kind === "TENOR" ? x.rateRowTenor : ""}`}>
                          {kind === "SALDO" ? (
                            <>
                              <div className={s.amountField}>
                              <span>From Rp</span>
                                <input
                                  value={rupiah(r.fromValue)}
                                  onChange={(e) => ubahBaris(i, { fromValue: hanyaDigit(e.target.value) })}
                                  inputMode="numeric"
                                  aria-label={`Balance starts at, row ${i + 1}`}
                                  placeholder="0"
                                />
                              </div>
                              <div className={s.amountField}>
                              <span>To Rp</span>
                                <input
                                  value={rupiah(r.toValue)}
                                  onChange={(e) => ubahBaris(i, { toValue: hanyaDigit(e.target.value) })}
                                  inputMode="numeric"
                                  aria-label={`Balance ends at, row ${i + 1}`}
                                  placeholder="No limit"
                                />
                              </div>
                            </>
                          ) : (
                            <div className={x.suffix}>
                              <input
                                value={r.fromValue}
                                onChange={(e) => ubahBaris(i, { fromValue: hanyaDigit(e.target.value) })}
                                inputMode="numeric"
                                aria-label={`Term, row ${i + 1}`}
                                placeholder="12"
                              />
                              <span aria-hidden="true">months</span>
                            </div>
                          )}
                          <div className={x.suffix}>
                            <input
                              value={r.rate}
                              onChange={(e) => ubahBaris(i, { rate: hanyaDesimal(e.target.value) })}
                              inputMode="decimal"
                              aria-label={`Interest rate, row ${i + 1}`}
                              placeholder="0.00"
                            />
                            <span aria-hidden="true">%</span>
                          </div>
                          {kind === "SALDO" ? (
                            <TombolBaris
                              label="rate row"
                              index={i}
                              total={extra.rates.length}
                              onMove={(arah) => onChange({ rates: geser(extra.rates, i, arah) })}
                              onRemove={() => onChange({ rates: extra.rates.filter((_, idx) => idx !== i) })}
                            />
                          ) : (
                            <button
                              type="button"
                              className={`${s.reorderButton} ${s.removeButton}`}
                              onClick={() => onChange({ rates: extra.rates.filter((_, idx) => idx !== i) })}
                              title="Remove rate row"
                              aria-label={`Remove rate row ${i + 1}`}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                <h3 className={x.subTitle}>Visitor input limits</h3>
                <div className={s.fieldGrid}>
                  <Campo
                    id={id("amount-default")}
                    label={categoryType === "KREDIT" ? "Initial loan amount" : "Initial amount"}
                    hint="Opsional. Harus berada di antara batas minimum dan maksimum."
                  >
                    <Rupiah id={id("amount-default")} value={extra.amountDefault} onChange={(v) => onChange({ amountDefault: v })} />
                  </Campo>
                  <Campo
                    id={id("amount-max")}
                    label={categoryType === "KREDIT" ? "Maximum loan amount" : "Maximum amount"}
                    hint={categoryType === "KREDIT" ? "Wajib untuk kredit." : "Opsional."}
                  >
                    <Rupiah id={id("amount-max")} value={extra.amountMax} onChange={(v) => onChange({ amountMax: v })} />
                  </Campo>
                  <Campo id={id("amount-step")} label="Amount increment" hint="Opsional, misalnya 50.000.">
                    <Rupiah id={id("amount-step")} value={extra.amountStep} onChange={(v) => onChange({ amountStep: v })} />
                  </Campo>
                  {categoryType === "TABUNGAN" && (
                    <>
                      <Campo id={id("monthly-min")} label="Minimum monthly deposit" hint="Opsional, untuk tabungan berjangka.">
                        <Rupiah id={id("monthly-min")} value={extra.monthlyMin} onChange={(v) => onChange({ monthlyMin: v })} />
                      </Campo>
                      <Campo id={id("monthly-step")} label="Monthly deposit increment" hint="Opsional.">
                        <Rupiah id={id("monthly-step")} value={extra.monthlyStep} onChange={(v) => onChange({ monthlyStep: v })} />
                      </Campo>
                    </>
                  )}
                </div>

                <h3 className={x.subTitle}>Taxes and fees</h3>
                <p className={s.panelDescription}>
                  Opsional. Isi hanya yang ditetapkan bank. Komponen yang kosong tidak dihitung dan
                  disebut sebagai belum termasuk di bawah hasil.
                </p>
                <div className={s.fieldGrid}>
                  {categoryType === "KREDIT" ? (
                    <>
                      <Campo id={id("provision")} label="Provision fee">
                        <Persen id={id("provision")} value={extra.provisionRate} onChange={(v) => onChange({ provisionRate: v })} />
                      </Campo>
                      <Campo id={id("insurance")} label="Insurance">
                        <Persen id={id("insurance")} value={extra.insuranceRate} onChange={(v) => onChange({ insuranceRate: v })} />
                      </Campo>
                    </>
                  ) : (
                    <>
                      <Campo id={id("tax")} label="Interest tax">
                        <Persen id={id("tax")} value={extra.taxRate} onChange={(v) => onChange({ taxRate: v })} />
                      </Campo>
                      <Campo id={id("tax-threshold")} label="Tax threshold" hint="Pajak dikenakan di atas nilai ini.">
                        <Rupiah id={id("tax-threshold")} value={extra.taxThreshold} onChange={(v) => onChange({ taxThreshold: v })} />
                      </Campo>
                    </>
                  )}
                </div>

                {kurang.length > 0 ? (
                  <p className={`${x.status} ${x.statusMissing}`} role="status">
                    Belum lengkap: {kurang.join(", ")}. Produk tidak bisa disimpan dengan kalkulator aktif
                    sebelum field ini terisi.
                  </p>
                ) : (
                  <p className={`${x.status} ${x.statusReady}`} role="status">
                    Data wajib sudah terisi. Server tetap memeriksa kewajaran angka saat disimpan.
                  </p>
                )}
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}

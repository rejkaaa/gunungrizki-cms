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
        title="Naikkan urutan"
        aria-label={`Naikkan ${label} ${index + 1}`}
      >
        <ChevronUp size={16} />
      </button>
      <button
        type="button"
        className={s.reorderButton}
        disabled={index === total - 1}
        onClick={() => onMove(1)}
        title="Turunkan urutan"
        aria-label={`Turunkan ${label} ${index + 1}`}
      >
        <ChevronDown size={16} />
      </button>
      <button
        type="button"
        className={`${s.reorderButton} ${s.removeButton}`}
        onClick={onRemove}
        title={`Hapus ${label}`}
        aria-label={`Hapus ${label} ${index + 1}`}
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
          <h2 id="product-specs-heading" className={s.panelTitle}>Spesifikasi tambahan</h2>
          <p className={s.panelDescription}>
            Baris bebas untuk hal yang tidak berupa angka, misalnya &quot;Dokumen: Fotokopi KTP&quot;
            atau &quot;Setoran lewat: Teller, transfer&quot;. Setoran minimum, biaya admin, dan jangka waktu
            sudah tampil otomatis dari Informasi produk.
          </p>
        </div>
      </header>
      <div className={s.panelBody}>
        <section className={s.orderedList} aria-label="Spesifikasi tambahan">
          <div className={s.listHeader}>
            <div>
              <h3 className={s.listTitle}>Baris spesifikasi</h3>
              <p className={s.listDescription}>Urutkan sesuai prioritas, maksimal 50 baris.</p>
            </div>
            <button
              type="button"
              className={s.addButton}
              disabled={specs.length >= 50}
              onClick={() => onChange([...specs, { label: "", value: "" }])}
            >
              <Plus size={15} aria-hidden="true" />
              Tambah
            </button>
          </div>
          <div className={s.listItems}>
            {specs.length === 0 && <p className={s.listEmpty}>Belum ada spesifikasi tambahan.</p>}
            {specs.map((item, i) => (
              <div key={i} className={x.specRow}>
                <input
                  className={s.listInput}
                  value={item.label}
                  maxLength={80}
                  onChange={(e) => ubah(i, { label: e.target.value })}
                  placeholder="Label"
                  aria-label={`Label spesifikasi ${i + 1}`}
                />
                <input
                  className={s.listInput}
                  value={item.value}
                  maxLength={300}
                  onChange={(e) => ubah(i, { value: e.target.value })}
                  placeholder="Isi"
                  aria-label={`Isi spesifikasi ${i + 1}`}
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
          <h2 id="product-calc-heading" className={s.panelTitle}>Kalkulator simulasi</h2>
          <p className={s.panelDescription}>
            Kalkulator di halaman produk memakai data di bawah ini. Setoran minimum dan tenor diambil
            dari Informasi produk. Tanpa metode hitung, kalkulator tidak tampil.
          </p>
        </div>
      </header>
      <div className={s.panelBody}>
        {!categoryType ? (
          <p className={`${x.status} ${x.statusOff}`} role="status">
            Kalkulator hanya tersedia untuk kategori Tabungan, Deposito, dan Kredit.
          </p>
        ) : (
          <>
            <Campo id={id("method")} label="Metode hitung">
              <SelectControl
                id={id("method")}
                className={s.select}
                value={extra.calcMethod}
                onChange={(e) => pilihMetode(e.target.value)}
              >
                <option value="">Tanpa kalkulator</option>
                {metode.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </SelectControl>
            </Campo>

            {extra.calcMethod && (
              <>
                {categoryType === "KREDIT" ? (
                  <Campo id={id("unit")} label="Satuan bunga" hint="Bunga kredit pada Informasi produk dibaca per bulan atau per tahun.">
                    <SelectControl
                      id={id("unit")}
                      className={s.select}
                      value={extra.rateUnit}
                      onChange={(e) => onChange({ rateUnit: e.target.value as ProductExtraForm["rateUnit"] })}
                    >
                      <option value="">Pilih satuan</option>
                      <option value="PER_BULAN">Per bulan</option>
                      <option value="PER_TAHUN">Per tahun</option>
                    </SelectControl>
                  </Campo>
                ) : null}

                {kind && (
                  <div className={s.field}>
                    <span className={s.fieldLabel} id={id("mode")}>Bentuk bunga</span>
                    <div className={x.segment} role="group" aria-labelledby={id("mode")}>
                      <button type="button" aria-pressed={!tabelAktif} onClick={() => onChange({ rateMode: "SINGLE" })}>
                        Satu bunga
                      </button>
                      <button type="button" aria-pressed={tabelAktif} onClick={() => onChange({ rateMode: "TABLE" })}>
                        {kind === "SALDO" ? "Bertingkat menurut saldo" : "Berbeda tiap tenor"}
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
                  <section className={s.orderedList} aria-label="Tabel bunga">
                    <div className={s.listHeader}>
                      <div>
                        <h3 className={s.listTitle}>{kind === "SALDO" ? "Bunga menurut saldo" : "Bunga menurut tenor"}</h3>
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
                        Tambah baris
                      </button>
                    </div>
                    <div className={x.rateTable}>
                      {extra.rates.length === 0 && <p className={s.listEmpty}>Belum ada baris bunga.</p>}
                      {extra.rates.map((r, i) => (
                        <div key={i} className={`${x.rateRow} ${kind === "TENOR" ? x.rateRowTenor : ""}`}>
                          {kind === "SALDO" ? (
                            <>
                              <div className={s.amountField}>
                                <span>Dari Rp</span>
                                <input
                                  value={rupiah(r.fromValue)}
                                  onChange={(e) => ubahBaris(i, { fromValue: hanyaDigit(e.target.value) })}
                                  inputMode="numeric"
                                  aria-label={`Saldo mulai dari, baris ${i + 1}`}
                                  placeholder="0"
                                />
                              </div>
                              <div className={s.amountField}>
                                <span>Sampai Rp</span>
                                <input
                                  value={rupiah(r.toValue)}
                                  onChange={(e) => ubahBaris(i, { toValue: hanyaDigit(e.target.value) })}
                                  inputMode="numeric"
                                  aria-label={`Saldo sampai, baris ${i + 1}`}
                                  placeholder="tanpa batas"
                                />
                              </div>
                            </>
                          ) : (
                            <div className={x.suffix}>
                              <input
                                value={r.fromValue}
                                onChange={(e) => ubahBaris(i, { fromValue: hanyaDigit(e.target.value) })}
                                inputMode="numeric"
                                aria-label={`Tenor, baris ${i + 1}`}
                                placeholder="12"
                              />
                              <span aria-hidden="true">bulan</span>
                            </div>
                          )}
                          <div className={x.suffix}>
                            <input
                              value={r.rate}
                              onChange={(e) => ubahBaris(i, { rate: hanyaDesimal(e.target.value) })}
                              inputMode="decimal"
                              aria-label={`Bunga, baris ${i + 1}`}
                              placeholder="0.00"
                            />
                            <span aria-hidden="true">%</span>
                          </div>
                          {kind === "SALDO" ? (
                            <TombolBaris
                              label="baris bunga"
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
                              title="Hapus baris bunga"
                              aria-label={`Hapus baris bunga ${i + 1}`}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                <h3 className={x.subTitle}>Batas isian pengunjung</h3>
                <div className={s.fieldGrid}>
                  <Campo
                    id={id("amount-default")}
                    label={categoryType === "KREDIT" ? "Plafon awal di kalkulator" : "Nominal awal di kalkulator"}
                    hint="Opsional. Harus berada di antara batas minimum dan maksimum."
                  >
                    <Rupiah id={id("amount-default")} value={extra.amountDefault} onChange={(v) => onChange({ amountDefault: v })} />
                  </Campo>
                  <Campo
                    id={id("amount-max")}
                    label={categoryType === "KREDIT" ? "Plafon maksimum" : "Nominal maksimum"}
                    hint={categoryType === "KREDIT" ? "Wajib untuk kredit." : "Opsional."}
                  >
                    <Rupiah id={id("amount-max")} value={extra.amountMax} onChange={(v) => onChange({ amountMax: v })} />
                  </Campo>
                  <Campo id={id("amount-step")} label="Kelipatan nominal" hint="Opsional, misalnya 50.000.">
                    <Rupiah id={id("amount-step")} value={extra.amountStep} onChange={(v) => onChange({ amountStep: v })} />
                  </Campo>
                  {categoryType === "TABUNGAN" && (
                    <>
                      <Campo id={id("monthly-min")} label="Setoran bulanan minimum" hint="Opsional, untuk tabungan berjangka.">
                        <Rupiah id={id("monthly-min")} value={extra.monthlyMin} onChange={(v) => onChange({ monthlyMin: v })} />
                      </Campo>
                      <Campo id={id("monthly-step")} label="Kelipatan setoran bulanan" hint="Opsional.">
                        <Rupiah id={id("monthly-step")} value={extra.monthlyStep} onChange={(v) => onChange({ monthlyStep: v })} />
                      </Campo>
                    </>
                  )}
                </div>

                <h3 className={x.subTitle}>Pajak dan biaya</h3>
                <p className={s.panelDescription}>
                  Opsional. Isi hanya yang ditetapkan bank. Komponen yang kosong tidak dihitung dan
                  disebut sebagai belum termasuk di bawah hasil.
                </p>
                <div className={s.fieldGrid}>
                  {categoryType === "KREDIT" ? (
                    <>
                      <Campo id={id("provision")} label="Provisi">
                        <Persen id={id("provision")} value={extra.provisionRate} onChange={(v) => onChange({ provisionRate: v })} />
                      </Campo>
                      <Campo id={id("insurance")} label="Asuransi">
                        <Persen id={id("insurance")} value={extra.insuranceRate} onChange={(v) => onChange({ insuranceRate: v })} />
                      </Campo>
                    </>
                  ) : (
                    <>
                      <Campo id={id("tax")} label="Pajak bunga">
                        <Persen id={id("tax")} value={extra.taxRate} onChange={(v) => onChange({ taxRate: v })} />
                      </Campo>
                      <Campo id={id("tax-threshold")} label="Ambang pajak" hint="Pajak dikenakan di atas nilai ini.">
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

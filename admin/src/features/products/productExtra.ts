import type {
  Product,
  ProductCalcMethod,
  ProductPayload,
  ProductRateUnit,
} from "./useProducts";
import type { ProductCategorySpecialType } from "./useProductCategories";

/** Bagian form produk di luar field dasar: spesifikasi bebas dan pengaturan kalkulator. */
export type ProductExtraForm = {
  specs: { label: string; value: string }[];
  calcMethod: ProductCalcMethod | "";
  rateUnit: ProductRateUnit | "";
  /** SINGLE memakai "Suku bunga" di Informasi produk; TABLE memakai tabel di bawah. */
  rateMode: "SINGLE" | "TABLE";
  rates: { fromValue: string; toValue: string; rate: string }[];
  amountMax: string;
  amountStep: string;
  amountDefault: string;
  monthlyMin: string;
  monthlyStep: string;
  taxRate: string;
  taxThreshold: string;
  provisionRate: string;
  insuranceRate: string;
};

export const METODE_PER_TIPE: Record<
  ProductCategorySpecialType,
  { value: ProductCalcMethod; label: string }[]
> = {
  TABUNGAN: [{ value: "TABUNGAN_MAJEMUK", label: "Bunga majemuk bulanan" }],
  DEPOSITO: [{ value: "DEPOSITO_SEDERHANA", label: "Bunga sederhana sesuai tenor" }],
  KREDIT: [
    { value: "KREDIT_FLAT", label: "Flat" },
    { value: "KREDIT_ANUITAS", label: "Anuitas" },
    { value: "KREDIT_FLAT_ANUITAS", label: "Flat dan anuitas (nasabah memilih)" },
  ],
};

export function extraKosong(): ProductExtraForm {
  return {
    specs: [],
    calcMethod: "",
    rateUnit: "",
    rateMode: "SINGLE",
    rates: [],
    amountMax: "",
    amountStep: "",
    amountDefault: "",
    monthlyMin: "",
    monthlyStep: "",
    taxRate: "",
    taxThreshold: "",
    provisionRate: "",
    insuranceRate: "",
  };
}

/** Nominal dari API ("5000000.00") menjadi digit tanpa desimal nol untuk kolom rupiah. */
const rupiahBersih = (v: string | null | undefined) =>
  v ? v.replace(/\.00$/, "") : "";
const desimalBersih = (v: string | null | undefined) =>
  v ? v.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "") : "";

export function extraDariProduk(p: Product): ProductExtraForm {
  const rates = p.rates ?? [];
  return {
    specs: (p.specs ?? []).map((s) => ({ label: s.label, value: s.value })),
    calcMethod: p.calcMethod ?? "",
    rateUnit: p.rateUnit ?? "",
    rateMode: rates.length > 0 ? "TABLE" : "SINGLE",
    rates: rates.map((r) => ({
      fromValue: rupiahBersih(r.fromValue),
      toValue: rupiahBersih(r.toValue),
      rate: desimalBersih(r.rate),
    })),
    amountMax: rupiahBersih(p.amountMax),
    amountStep: rupiahBersih(p.amountStep),
    amountDefault: rupiahBersih(p.amountDefault),
    monthlyMin: rupiahBersih(p.monthlyMin),
    monthlyStep: rupiahBersih(p.monthlyStep),
    taxRate: desimalBersih(p.taxRate),
    taxThreshold: rupiahBersih(p.taxThreshold),
    provisionRate: desimalBersih(p.provisionRate),
    insuranceRate: desimalBersih(p.insuranceRate),
  };
}

/** Jenis tabel bunga mengikuti kategori: tabungan menurut saldo, deposito menurut tenor. */
export const jenisTabel = (tipe: ProductCategorySpecialType | null) =>
  tipe === "TABUNGAN" ? "SALDO" : tipe === "DEPOSITO" ? "TENOR" : null;

export function extraKePayload(
  e: ProductExtraForm,
  tipe: ProductCategorySpecialType | null,
): Partial<ProductPayload> {
  const metode = e.calcMethod || null;
  const pakaiTabel = Boolean(metode) && e.rateMode === "TABLE" && jenisTabel(tipe) !== null;
  const angka = (v: string) => (v.trim() === "" ? null : v.trim());
  return {
    specs: e.specs
      .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
      .filter((s) => s.label && s.value),
    calcMethod: metode,
    rateUnit: metode ? e.rateUnit || null : null,
    rateKind: pakaiTabel ? jenisTabel(tipe) : null,
    rates: pakaiTabel
      ? e.rates.map((r) => ({
          fromValue: r.fromValue.trim() || "0",
          toValue: jenisTabel(tipe) === "SALDO" ? angka(r.toValue) : null,
          rate: r.rate.trim(),
        }))
      : [],
    amountMax: angka(e.amountMax),
    amountStep: angka(e.amountStep),
    amountDefault: angka(e.amountDefault),
    monthlyMin: angka(e.monthlyMin),
    monthlyStep: angka(e.monthlyStep),
    taxRate: angka(e.taxRate),
    taxThreshold: angka(e.taxThreshold),
    provisionRate: angka(e.provisionRate),
    insuranceRate: angka(e.insuranceRate),
  };
}

type Dasar = {
  interestRate: string;
  minimumAmount: string;
  tenorMonthsMin: string;
  tenorMonthsMax: string;
};

/**
 * Daftar field wajib yang belum terisi untuk mengaktifkan kalkulator. Hanya petunjuk
 * untuk admin; pemeriksaan yang berlaku tetap dilakukan API saat disimpan.
 */
export function kurangKalkulator(
  e: ProductExtraForm,
  d: Dasar,
  tipe: ProductCategorySpecialType | null,
): string[] {
  if (!e.calcMethod || !tipe) return [];
  const kurang: string[] = [];
  const tabelAktif = e.rateMode === "TABLE" && jenisTabel(tipe) !== null;
  if (!e.rateUnit) kurang.push("Satuan bunga");
  if (tabelAktif) {
    if (e.rates.length === 0) kurang.push("Minimal satu baris tabel bunga");
  } else if (!d.interestRate.trim()) kurang.push("Suku bunga");
  if (!d.minimumAmount.trim()) {
    kurang.push(
      tipe === "KREDIT" ? "Plafon minimum" : tipe === "DEPOSITO" ? "Penempatan minimum" : "Setoran awal minimum",
    );
  }
  if (tipe === "KREDIT" && !e.amountMax.trim()) kurang.push("Plafon maksimum");
  const tenorDariTabel = tipe === "DEPOSITO" && tabelAktif;
  if (!tenorDariTabel && (!d.tenorMonthsMin.trim() || !d.tenorMonthsMax.trim())) {
    kurang.push("Tenor minimum dan maksimum");
  }
  return kurang;
}

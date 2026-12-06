import type {
  ProductCalcMethod,
  ProductRateKind,
  ProductRateUnit,
  ProductType,
} from '@prisma/client';

type Num = string | number | null | undefined;

export type KalkulatorInput = {
  /** Tipe khusus kategori produk; null untuk kategori biasa. */
  categoryType: ProductType | null;
  calcMethod?: ProductCalcMethod | null;
  rateUnit?: ProductRateUnit | null;
  rateKind?: ProductRateKind | null;
  interestRate?: Num;
  minimumAmount?: Num;
  amountMax?: Num;
  amountStep?: Num;
  amountDefault?: Num;
  monthlyMin?: Num;
  monthlyStep?: Num;
  tenorMonthsMin?: Num;
  tenorMonthsMax?: Num;
  taxRate?: Num;
  taxThreshold?: Num;
  provisionRate?: Num;
  insuranceRate?: Num;
  rates?: { fromValue: Num; toValue?: Num; rate: Num }[];
};

const METODE_UNTUK_TIPE: Record<ProductCalcMethod, ProductType> = {
  TABUNGAN_MAJEMUK: 'TABUNGAN',
  DEPOSITO_SEDERHANA: 'DEPOSITO',
  KREDIT_FLAT: 'KREDIT',
  KREDIT_ANUITAS: 'KREDIT',
  KREDIT_FLAT_ANUITAS: 'KREDIT',
};

const ada = (v: Num) => v !== null && v !== undefined && String(v) !== '';
const angka = (v: Num) => (ada(v) ? Number(v) : NaN);

/**
 * Memeriksa apakah pengaturan kalkulator sebuah produk lengkap dan masuk akal.
 * Mengembalikan daftar pesan galat (kosong = boleh disimpan). Produk tanpa
 * metode hitung selalu lolos: kalkulator tidak aktif dan tidak ada angka tampil.
 */
export function periksaKalkulator(p: KalkulatorInput): string[] {
  const galat: string[] = [];
  const rates = p.rates ?? [];

  if (!p.calcMethod) return galat;

  const tipe = METODE_UNTUK_TIPE[p.calcMethod];
  if (!p.categoryType) {
    galat.push(
      'Kalkulator hanya tersedia untuk kategori Tabungan, Deposito, atau Kredit',
    );
    return galat;
  }
  if (p.categoryType !== tipe) {
    galat.push('Metode hitung tidak sesuai dengan kategori produk');
    return galat;
  }

  if (!p.rateUnit) galat.push('Satuan bunga wajib diisi');
  if (tipe !== 'KREDIT' && p.rateUnit === 'PER_BULAN') {
    galat.push('Bunga tabungan dan deposito dinyatakan per tahun');
  }

  if (rates.length > 0) {
    if (!p.rateKind) galat.push('Jenis tabel bunga wajib dipilih');
    if (tipe === 'KREDIT')
      galat.push('Kredit memakai satu bunga, bukan tabel bunga');
    if (tipe === 'TABUNGAN' && p.rateKind === 'TENOR') {
      galat.push('Tabel bunga tabungan disusun menurut saldo');
    }
    if (tipe === 'DEPOSITO' && p.rateKind === 'SALDO') {
      galat.push('Tabel bunga deposito disusun menurut tenor');
    }
    galat.push(...periksaTabel(p.rateKind ?? null, rates));
  } else if (!ada(p.interestRate)) {
    galat.push('Suku bunga atau tabel bunga wajib diisi');
  }

  const min = angka(p.minimumAmount);
  const max = angka(p.amountMax);
  const tMin = angka(p.tenorMonthsMin);
  const tMax = angka(p.tenorMonthsMax);

  if (!(min > 0)) {
    galat.push(
      tipe === 'KREDIT'
        ? 'Plafon minimum wajib diisi'
        : tipe === 'DEPOSITO'
          ? 'Penempatan minimum wajib diisi'
          : 'Setoran awal minimum wajib diisi',
    );
  }
  if (tipe === 'KREDIT') {
    if (!(max > 0)) galat.push('Plafon maksimum wajib diisi');
    else if (min > 0 && max < min) {
      galat.push('Plafon maksimum tidak boleh lebih kecil dari plafon minimum');
    }
  }

  const tenorDariTabel =
    tipe === 'DEPOSITO' && p.rateKind === 'TENOR' && rates.length > 0;
  if (!tenorDariTabel) {
    if (!(tMin > 0) || !(tMax > 0)) {
      galat.push('Tenor minimum dan maksimum wajib diisi');
    } else if (tMin > tMax) {
      galat.push('Tenor minimum tidak boleh lebih besar dari tenor maksimum');
    }
  }

  if (ada(p.amountStep) && !(angka(p.amountStep) > 0)) {
    galat.push('Kelipatan nominal harus lebih dari 0');
  }
  if (ada(p.amountDefault)) {
    const d = angka(p.amountDefault);
    if (!(d > 0) || (min > 0 && d < min) || (max > 0 && d > max)) {
      galat.push(
        'Nilai awal nominal harus berada di antara batas minimum dan maksimum',
      );
    }
  }
  if (tipe === 'TABUNGAN') {
    if (ada(p.monthlyMin) && !(angka(p.monthlyMin) >= 0)) {
      galat.push('Setoran bulanan minimum tidak boleh negatif');
    }
    if (ada(p.monthlyStep) && !(angka(p.monthlyStep) > 0)) {
      galat.push('Kelipatan setoran bulanan harus lebih dari 0');
    }
  }

  for (const [nama, nilai] of [
    ['Pajak bunga', p.taxRate],
    ['Provisi', p.provisionRate],
    ['Asuransi', p.insuranceRate],
  ] as const) {
    if (ada(nilai) && !(angka(nilai) >= 0 && angka(nilai) <= 100)) {
      galat.push(`${nama} harus antara 0 dan 100 persen`);
    }
  }
  if (ada(p.taxThreshold) && !(angka(p.taxThreshold) >= 0)) {
    galat.push('Ambang pajak tidak boleh negatif');
  }

  return galat;
}

function periksaTabel(
  kind: ProductRateKind | null,
  rates: NonNullable<KalkulatorInput['rates']>,
): string[] {
  const galat: string[] = [];
  if (rates.some((r) => !(angka(r.rate) >= 0) || !ada(r.rate))) {
    galat.push('Setiap baris tabel bunga harus punya bunga yang valid');
  }
  if (!kind) return galat;

  const baris = rates
    .map((r) => ({
      dari: angka(r.fromValue),
      sampai: ada(r.toValue) ? angka(r.toValue) : null,
    }))
    .sort((a, b) => a.dari - b.dari);

  if (baris.some((b) => Number.isNaN(b.dari) || b.dari < 0)) {
    galat.push('Batas bawah pada tabel bunga tidak valid');
    return galat;
  }

  if (kind === 'TENOR') {
    if (baris.some((b) => !Number.isInteger(b.dari) || b.dari < 1)) {
      galat.push(
        'Tenor pada tabel bunga harus bilangan bulat bulan, minimal 1',
      );
    }
    if (baris.some((b) => b.sampai !== null)) {
      galat.push('Tabel bunga per tenor tidak memakai batas atas');
    }
    if (new Set(baris.map((b) => b.dari)).size !== baris.length) {
      galat.push('Tenor pada tabel bunga tidak boleh sama');
    }
    return galat;
  }

  for (let i = 0; i < baris.length; i += 1) {
    const b = baris[i];
    const terakhir = i === baris.length - 1;
    if (b.sampai === null && !terakhir) {
      galat.push(
        'Hanya baris terakhir tabel bunga yang boleh tanpa batas atas',
      );
    }
    if (b.sampai !== null && !(b.sampai > b.dari)) {
      galat.push('Batas atas tabel bunga harus lebih besar dari batas bawah');
    }
    const berikut = baris[i + 1];
    if (berikut && b.sampai !== null && berikut.dari < b.sampai) {
      galat.push(
        'Rentang saldo pada tabel bunga tidak boleh saling tumpang tindih',
      );
    }
  }
  return [...new Set(galat)];
}

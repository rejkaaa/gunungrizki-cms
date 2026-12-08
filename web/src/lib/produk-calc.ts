/** Rumus murni kalkulator. Nilai bunga dimasukkan sebagai asumsi simulasi oleh pengunjung. */

/** "4,00%" -> 4 ; "hingga 6,5 %" -> 6.5 ; angka "3.5" -> 3.5. */
export function parseRate(s?: string | null): number | null {
  if (!s) return null;
  const m = s.match(/(\d+(?:[.,]\d+)?)\s*%/) ?? s.trim().match(/^(\d+(?:[.,]\d+)?)$/);
  return m ? parseFloat(m[1].replace(",", ".")) : null;
}

export type ProductCalcType = "TABUNGAN" | "DEPOSITO" | "KREDIT";
export type CreditMethod = "flat" | "anuitas";
export type ProjectionPoint = { month: number; value: number };

export const rupiah = (n: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Math.round(n));

/** Bunga majemuk bulanan dengan setoran bulanan. */
export function simTabungan(awal: number, bulanan: number, n: number, ratePa: number) {
  const i = ratePa / 100 / 12;
  const g = Math.pow(1 + i, n);
  const total = awal * g + (i ? (bulanan * (g - 1)) / i : bulanan * n);
  const setoran = awal + bulanan * n;
  return { total, setoran, bunga: total - setoran };
}

/** Bunga sederhana pro rata. */
export function simDeposito(p: number, n: number, ratePa: number) {
  const bunga = (p * (ratePa / 100) * n) / 12;
  return { bunga, total: p + bunga };
}

export function simKredit(p: number, n: number, ratePa: number, metode: CreditMethod) {
  if (metode === "flat") {
    const bunga = (p * (ratePa / 100) * n) / 12;
    return { angsuran: (p + bunga) / n, total: p + bunga, bunga };
  }
  const i = ratePa / 100 / 12;
  const a = i ? (p * i) / (1 - Math.pow(1 + i, -n)) : p / n;
  return { angsuran: a, total: a * n, bunga: a * n - p };
}

/** Seri bulanan untuk grafik, memakai asumsi dan rumus yang sama dengan hasil kalkulator. */
export function simProjection(
  type: ProductCalcType,
  amount: number,
  monthly: number,
  months: number,
  ratePa: number,
  method: CreditMethod,
): ProjectionPoint[] {
  const n = Math.min(360, Math.max(1, Math.round(months)));
  const principal = Math.max(0, amount);
  const rate = Math.max(0, ratePa);
  const monthlyRate = rate / 100 / 12;
  const points: ProjectionPoint[] = [{ month: 0, value: principal }];

  if (type === "TABUNGAN") {
    let balance = principal;
    for (let month = 1; month <= n; month += 1) {
      balance = balance * (1 + monthlyRate) + Math.max(0, monthly);
      points.push({ month, value: balance });
    }
    return points;
  }

  if (type === "DEPOSITO") {
    for (let month = 1; month <= n; month += 1) {
      points.push({ month, value: principal + (principal * (rate / 100) * month) / 12 });
    }
    return points;
  }

  const installment = simKredit(principal, n, rate, method).angsuran;
  let balance = principal;
  for (let month = 1; month <= n; month += 1) {
    balance = method === "flat" ? principal * (1 - month / n) : balance * (1 + monthlyRate) - installment;
    points.push({ month, value: Math.max(0, balance) });
  }
  return points;
}

/**
 * Bunga awal kalkulator (persen per tahun) dari data produk. Satuan per bulan dikali 12.
 * Tabel bunga: nilai tertinggi untuk tabungan/deposito, terendah untuk kredit, sama seperti angka besar di kartu.
 * Mengembalikan null bila produk tidak punya angka bunga yang bisa dibaca.
 */
export function asumsiBungaTahunan(
  type: ProductCalcType,
  p: { interestRate?: string | null; rateUnit?: "PER_TAHUN" | "PER_BULAN" | null; rates?: { rate: string }[] },
): number | null {
  const tabel = (p.rates ?? []).map((r) => parseRate(r.rate)).filter((n): n is number => n != null);
  const nilai = tabel.length > 0
    ? (type === "KREDIT" ? Math.min(...tabel) : Math.max(...tabel))
    : parseRate(p.interestRate);
  if (nilai == null) return null;
  return p.rateUnit === "PER_BULAN" ? Number((nilai * 12).toFixed(2)) : nilai;
}

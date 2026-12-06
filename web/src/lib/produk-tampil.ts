/**
 * Bahan tampilan produk yang diturunkan dari data CMS: angka besar, baris spesifikasi otomatis,
 * dan format angka. Fungsi murni tanpa akses jaringan, aman dipakai di server maupun klien.
 */

export type TipeProduk = "TABUNGAN" | "DEPOSITO" | "KREDIT" | null;
export type SatuanBunga = "PER_TAHUN" | "PER_BULAN" | null | undefined;
export type BarisBunga = { fromValue: string; toValue: string | null; rate: string };

/** "5000000.00" -> "Rp 5.000.000". Nilai bukan angka dikembalikan apa adanya. */
export function formatRupiah(nilai: string | number | null | undefined): string | null {
  if (nilai === null || nilai === undefined || nilai === "") return null;
  const angka = Number(nilai);
  if (!Number.isFinite(angka)) return String(nilai);
  return `Rp ${Math.round(angka).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
}

/** "4.25" -> "4,25%". Nilai bukan angka dikembalikan apa adanya. */
export function formatBunga(nilai: string | null | undefined): string | null {
  if (nilai === null || nilai === undefined) return null;
  const teks = nilai.trim();
  if (!teks) return null;
  return /^\d+(?:[.,]\d+)?$/.test(teks) ? `${teks.replace(".", ",")}%` : teks;
}

const satuanTeks = (satuan: SatuanBunga) =>
  satuan === "PER_BULAN" ? "per bulan" : satuan === "PER_TAHUN" ? "per tahun" : "";

export type AngkaBesar = { nilai: string; label: string };

/**
 * Angka besar di kartu produk. Bunga tunggal: angka itu. Tabel bunga: nilai tertinggi
 * ("hingga") untuk tabungan dan deposito, nilai terendah ("mulai dari") untuk kredit.
 */
export function angkaBesar(p: {
  tipe: TipeProduk;
  interestRate: string | null;
  rateUnit?: SatuanBunga;
  rates?: BarisBunga[];
}): AngkaBesar | null {
  const satuan = satuanTeks(p.rateUnit);
  const dasar = satuan ? `suku bunga ${satuan}` : "suku bunga";
  const tabel = (p.rates ?? [])
    .map((r) => ({ teks: r.rate, angka: Number(r.rate) }))
    .filter((r) => Number.isFinite(r.angka));

  if (tabel.length > 0) {
    const urut = [...tabel].sort((a, b) => a.angka - b.angka);
    const rendah = urut[0];
    const tinggi = urut[urut.length - 1];
    if (rendah.angka === tinggi.angka) return { nilai: formatBunga(tinggi.teks)!, label: dasar };
    const pakaiRendah = p.tipe === "KREDIT";
    return {
      nilai: formatBunga((pakaiRendah ? rendah : tinggi).teks)!,
      label: `${dasar}, ${pakaiRendah ? "mulai dari" : "hingga"}`,
    };
  }

  const nilai = formatBunga(p.interestRate);
  return nilai ? { nilai, label: dasar } : null;
}

/** Jangka waktu: "12 bulan", "6–36 bulan", atau "Mulai 6 bulan". */
export function teksTenor(min: number | null | undefined, max: number | null | undefined): string | null {
  if (min == null && max == null) return null;
  if (min != null && max != null) return min === max ? `${min} bulan` : `${min}–${max} bulan`;
  return min != null ? `Mulai ${min} bulan` : `Hingga ${max} bulan`;
}

function barisDariTabel(
  rates: BarisBunga[],
  rateUnit: SatuanBunga,
  kind: "TENOR" | "SALDO" | null | undefined,
): [string, string][] {
  const satuan = satuanTeks(rateUnit);
  return rates.flatMap((r): [string, string][] => {
    const bunga = formatBunga(r.rate);
    if (!bunga) return [];
    const nilai = satuan ? `${bunga} ${satuan}` : bunga;
    if (kind === "TENOR") {
      const bulan = Number(r.fromValue);
      return Number.isFinite(bulan) ? [[`Bunga tenor ${bulan} bulan`, nilai]] : [];
    }
    const dari = formatRupiah(r.fromValue);
    const sampai = formatRupiah(r.toValue);
    if (!dari) return [];
    return [[sampai ? `Bunga saldo ${dari} sampai ${sampai}` : `Bunga saldo ${dari} ke atas`, nilai]];
  });
}

export type MasukanSpesifikasi = {
  tipe: TipeProduk;
  interestNote: string | null;
  minimumAmount: string | null;
  amountMax?: string | null;
  adminFee: string | null;
  tenorMin: number | null;
  tenorMax: number | null;
  rateUnit?: SatuanBunga;
  rateKind?: "TENOR" | "SALDO" | null;
  rates?: BarisBunga[];
  specs?: { label: string; value: string }[];
};

/**
 * Baris spesifikasi: dari kolom terstruktur (satu sumber dengan kalkulator) lalu baris bebas
 * dari CMS. Nilai kosong tidak ditampilkan.
 */
export function barisSpesifikasi(p: MasukanSpesifikasi): [string, string][] {
  const baris: [string, string][] = [];
  const awal = formatRupiah(p.minimumAmount);
  if (awal) {
    baris.push([
      p.tipe === "KREDIT" ? "Plafon minimum" : p.tipe === "DEPOSITO" ? "Penempatan minimum" : "Setoran minimum",
      awal,
    ]);
  }
  const maksimum = formatRupiah(p.amountMax);
  if (maksimum) baris.push([p.tipe === "KREDIT" ? "Plafon maksimum" : "Nominal maksimum", maksimum]);
  if (p.adminFee != null && p.adminFee !== "") {
    baris.push(["Biaya administrasi", Number(p.adminFee) === 0 ? "Bebas biaya" : (formatRupiah(p.adminFee) ?? p.adminFee)]);
  }
  const tenor = teksTenor(p.tenorMin, p.tenorMax);
  if (tenor) baris.push(["Jangka waktu", tenor]);
  baris.push(...barisDariTabel(p.rates ?? [], p.rateUnit, p.rateKind));
  if (p.interestNote?.trim()) baris.push(["Catatan bunga", p.interestNote.trim()]);
  for (const s of p.specs ?? []) {
    if (s.label.trim() && s.value.trim()) baris.push([s.label.trim(), s.value.trim()]);
  }
  return baris;
}

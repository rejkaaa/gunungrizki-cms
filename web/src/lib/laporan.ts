/** Label kategori dokumen (sama seperti halaman sebelumnya). */
export const KATEGORI: Record<string, string> = {
  LAPORAN_TAHUNAN: "Laporan Tahunan",
  LAPORAN_KEUANGAN: "Laporan Keuangan",
  GCG: "Tata Kelola Perusahaan",
  KEBERLANJUTAN: "Laporan Keberlanjutan",
  PIAGAM_AUDIT: "Piagam Audit Internal",
  LAINNYA: "Lainnya",
};

export const labelKategori = (c: string) => KATEGORI[c] ?? c;

/** Satu palet per kategori: latar sampul dan warna garis kontur. */
const PALETTE: Record<string, { bg: string; line: string }> = {
  LAPORAN_TAHUNAN: { bg: "#0B1B33", line: "#8FB0E8" },
  LAPORAN_KEUANGAN: { bg: "#0C2431", line: "#7FD1C4" },
  GCG: { bg: "#0D2820", line: "#E8C468" },
  KEBERLANJUTAN: { bg: "#12301F", line: "#9BD6A8" },
  PIAGAM_AUDIT: { bg: "#2A1A33", line: "#D5A8F0" },
  LAINNYA: { bg: "#1F2A33", line: "#A8C8F0" },
};

export const paletteOf = (c: string) => PALETTE[c] ?? PALETTE.LAINNYA;

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api";

/** Tautan unduhan langsung ke endpoint API (bukan path penyimpanan). */
export const downloadUrl = (id: string | number) => `${API}/documents/${id}/download`;

export const yearId = (year: number) => `arsip-${year}`;

/** Bentuk data yang dikirim server ke komponen client (sederhana dan serializable). */
export type ArsipDoc = { id: string; title: string; category: string; sizeLabel: string; url: string };
export type ArsipGroup = { year: number; docs: ArsipDoc[] };

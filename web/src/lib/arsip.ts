/** Teks dan helper untuk arsip artikel. Samakan teks dengan yang sudah dipakai StatusKonten.tsx bila berbeda. */
export const ARSIP_DESCRIPTION = "Informasi terbaru, kegiatan, dan panduan layanan dari BPR Gunung Rizki.";
export const ARSIP_META_DESCRIPTION = "Berita, tips finansial, dan informasi terbaru dari BPR Gunung Rizki Pusaka Utama.";

export const STATUS_TEXT = {
  error: "Daftar artikel sedang tidak dapat dimuat. Terjadi gangguan sementara. Silakan muat ulang halaman ini beberapa saat lagi.",
  empty: "Belum ada artikel yang diterbitkan.",
  emptyCategory: "Belum ada artikel di kategori ini.",
  emptySearch: (q: string) => `Tidak ada artikel yang cocok dengan pencarian Anda${q ? ` untuk \u201c${q}\u201d` : ""}.`,
} as const;

/** "?page=abc" atau nilai < 1 menjadi 1. */
export const toPage = (v?: string) => {
  const n = Number.parseInt(v ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
};

export const categoryDescriptionFallback = (name: string) => `Kumpulan artikel ${name} dari BPR Gunung Rizki Pusaka Utama.`;

import { formatBytes, type DocumentItem } from "@/lib/api";
import { downloadUrl, type ArsipDoc, type ArsipGroup } from "@/lib/laporan";

/** Hanya untuk Server Component: mengubah data API menjadi data ringan untuk komponen client. */
export type YearGroup = { year: number; documents: DocumentItem[] };

export const toArsipDoc = (d: DocumentItem): ArsipDoc => ({
  id: String(d.id),
  title: d.title,
  category: d.category,
  coverImage: d.coverImage,
  sizeLabel: formatBytes(d.size),
  url: downloadUrl(d.id),
});

export const toArsip = (groups: readonly YearGroup[]): ArsipGroup[] =>
  groups.map((g) => ({
    year: g.year,
    docs: g.documents.map(toArsipDoc),
    total: g.documents.length,
    page: 1,
    totalPages: 1,
  }));

type WithUpload = DocumentItem & { createdAt?: string | null };

/**
 * Dokumen terbit dengan createdAt (waktu unggah) paling baru di semua tahun.
 * createdAt hanya dipakai untuk memilih; tidak pernah dikirim ke browser atau ditampilkan.
 * Mengembalikan null bila tidak ada createdAt yang valid.
 */
export function pickRecent(groups: readonly YearGroup[]): { doc: ArsipDoc; year: number } | null {
  let best: { doc: DocumentItem; year: number; t: number } | null = null;
  for (const g of groups) {
    for (const doc of g.documents) {
      const t = Date.parse(String((doc as WithUpload).createdAt ?? ""));
      if (Number.isNaN(t)) continue;
      if (!best || t > best.t) best = { doc, year: g.year, t };
    }
  }
  return best ? { doc: toArsipDoc(best.doc), year: best.year } : null;
}

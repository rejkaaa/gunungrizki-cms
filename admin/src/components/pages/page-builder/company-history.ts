/**
 * Model data blok Sejarah Perusahaan (`company-history`) untuk admin.
 *
 * Disimpan di `Page.layoutData` -> block.props. Tidak ada tabel/migrasi baru.
 *
 *   props = {
 *     title: string,                 // judul halaman/blok
 *     description?: string,          // pengantar, teks biasa (baris kosong = paragraf baru)
 *     entries: Array<{
 *       id: string,                  // stabil; dibuat sekali saat entri dibuat
 *       year: string,                // disarankan 4 digit, mis. "2000"
 *       title: string,
 *       description: string,         // teks biasa
 *       mediaId?: string,            // Media Library; divalidasi API (bersarang)
 *       alt?: string,                // teks alternatif; kosong -> memakai alt media -> judul
 *       media?: {...}                // HANYA dibaca: diisi API saat layout dibaca, tidak dikirim balik
 *     }>
 *   }
 *
 * Urutan array = urutan kronologi di website. Bentuk foto, warna blok, sisi kiri/kanan,
 * dan paralaks adalah perilaku renderer (berdasarkan indeks), TIDAK disimpan.
 *
 * Batas harus sama dengan `api/.../company-history.util.ts`.
 */

export const COMPANY_HISTORY_COMPONENT = "company-history" as const;

export const COMPANY_HISTORY_LIMITS = {
  entries: 60,
  title: 120,
  description: 600,
  year: 10,
  entryTitle: 120,
  entryDescription: 1500,
  alt: 200,
} as const;

export type CompanyHistoryMedia = {
  id: string;
  storedName: string;
  alt?: string | null;
  [key: string]: unknown;
};

export type CompanyHistoryEntry = {
  id: string;
  year: string;
  title: string;
  description: string;
  mediaId?: string;
  alt?: string;
  media?: CompanyHistoryMedia | null;
};

export type CompanyHistoryProps = {
  title: string;
  description?: string;
  entries: CompanyHistoryEntry[];
};

/** Props awal untuk `TOOL_DEFINITIONS`: sengaja kosong (tidak ada fakta rekaan). */
export const COMPANY_HISTORY_DEFAULT_PROPS: CompanyHistoryProps = {
  title: "Sejarah Perusahaan",
  description: "",
  entries: [],
};

const isRecord = (v: unknown): v is Record<string, unknown> =>
  Boolean(v) && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));

export function newEntryId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `h-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Membaca props apa pun menjadi bentuk aman; entri tanpa id diberi id. Tidak mengubah objek asli. */
export function readCompanyHistory(props: Record<string, unknown>): CompanyHistoryProps {
  const raw = Array.isArray(props.entries) ? props.entries : [];
  const seen = new Set<string>();
  const entries: CompanyHistoryEntry[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    let id = str(item.id);
    if (!id || seen.has(id)) id = newEntryId();
    seen.add(id);
    const mediaId = str(item.mediaId);
    const media = isRecord(item.media) && typeof item.media.id === "string" ? (item.media as CompanyHistoryMedia) : null;
    entries.push({
      id,
      year: str(item.year),
      title: str(item.title),
      description: str(item.description),
      ...(mediaId ? { mediaId } : {}),
      ...(str(item.alt) ? { alt: str(item.alt) } : {}),
      media,
    });
  }
  return {
    title: str(props.title),
    description: str(props.description),
    entries,
  };
}

/** Konten yang cukup untuk dirender di website (dipakai `hasRenderablePageContent()`). */
export function hasCompanyHistoryContent(props: Record<string, unknown>) {
  return readCompanyHistory(props).entries.some((e) => e.title.trim() || e.description.trim());
}

export const isFourDigitYear = (year: string) => /^\d{4}$/.test(year.trim());

/** Paragraf dari teks biasa: dipisah baris kosong. */
export function toParagraphs(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

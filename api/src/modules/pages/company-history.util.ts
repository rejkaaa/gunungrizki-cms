import { randomUUID } from "node:crypto";

/**
 * Sanitasi + helper media untuk blok `company-history`.
 * Dipanggil dari `page-layout.util.ts` (sanitizeBlock) dan `pages.service.ts` (media bersarang).
 * Teks diperlakukan sebagai TEKS BIASA (tidak ada HTML); React di web meng-escape saat render.
 * Batas harus sama dengan `admin/.../company-history.ts`.
 */

export const COMPANY_HISTORY_LIMITS = {
  entries: 60,
  title: 120,
  description: 600,
  year: 10,
  entryTitle: 120,
  entryDescription: 1500,
  alt: 200,
} as const;

type Rec = Record<string, unknown>;
const isRecord = (v: unknown): v is Rec => Boolean(v) && typeof v === "object" && !Array.isArray(v);

/** Teks biasa: tanpa karakter kontrol (kecuali baris baru), CRLF -> LF, dipotong ke `max`. */
function text(value: unknown, max: number, { multiline = false } = {}) {
  if (typeof value !== "string") return "";
  let s = value.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  if (!multiline) s = s.replace(/\n+/g, " ");
  s = s.trim();
  return s.length > max ? s.slice(0, max).trimEnd() : s;
}

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const cleanId = (v: unknown) => (typeof v === "string" && ID_PATTERN.test(v) ? v : null);
/**
 * ID media TIDAK dibuang bila formatnya aneh: string tak kosong dipertahankan apa adanya (maks 128)
 * supaya `validateLayoutMedia()` menolaknya sebagai media tidak ditemukan, sama seperti blok lain.
 */
const rawMediaId = (v: unknown) => (typeof v === "string" && v.trim() && v.length <= 128 ? v.trim() : null);

/**
 * Mengembalikan props yang didukung saja. `media` (hasil enrichment) TIDAK disalin:
 * ia dibangun ulang saat layout dibaca.
 */
export function sanitizeCompanyHistoryProps(props: unknown): Rec {
  const source = isRecord(props) ? props : {};
  const rawEntries = Array.isArray(source.entries) ? source.entries.slice(0, COMPANY_HISTORY_LIMITS.entries) : [];
  const seen = new Set<string>();
  const entries: Rec[] = [];

  for (const raw of rawEntries) {
    if (!isRecord(raw)) continue;
    let id = cleanId(raw.id);
    if (!id || seen.has(id)) id = randomUUID();
    seen.add(id);

    const mediaId = rawMediaId(raw.mediaId);
    const alt = text(raw.alt, COMPANY_HISTORY_LIMITS.alt);
    entries.push({
      id,
      year: text(raw.year, COMPANY_HISTORY_LIMITS.year),
      title: text(raw.title, COMPANY_HISTORY_LIMITS.entryTitle),
      description: text(raw.description, COMPANY_HISTORY_LIMITS.entryDescription, { multiline: true }),
      ...(mediaId ? { mediaId } : {}),
      ...(mediaId && alt ? { alt } : {}),
    });
  }

  return {
    title: text(source.title, COMPANY_HISTORY_LIMITS.title),
    description: text(source.description, COMPANY_HISTORY_LIMITS.description, { multiline: true }),
    entries,
  };
}

/** ID media dari semua entri (untuk `validateLayoutMedia`). Tanpa duplikat. */
export function collectCompanyHistoryMediaIds(props: unknown): string[] {
  if (!isRecord(props) || !Array.isArray(props.entries)) return [];
  const ids = new Set<string>();
  for (const entry of props.entries) {
    if (isRecord(entry)) {
      const id = rawMediaId(entry.mediaId);
      if (id) ids.add(id);
    }
  }
  return [...ids];
}

/**
 * Mengisi `entries[n].media` dari peta media yang sudah dimuat (untuk `withLayoutMedia`).
 * Mengembalikan props baru; props asli tidak diubah. Media yang tidak ditemukan -> `media: null`.
 */
export function attachCompanyHistoryMedia<M>(props: Rec, findMedia: (id: string) => M | null | undefined): Rec {
  if (!Array.isArray(props.entries)) return props;
  return {
    ...props,
    entries: props.entries.map((entry) => {
      if (!isRecord(entry)) return entry;
      const id = rawMediaId(entry.mediaId);
      return { ...entry, media: id ? (findMedia(id) ?? null) : null };
    }),
  };
}

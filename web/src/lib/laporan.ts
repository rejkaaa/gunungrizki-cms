import type {
  ArsipCategory,
  ArsipDoc,
  PublishedDocumentArchive,
  PublishedDocumentPage,
  PublicDocumentSummary,
} from "./laporan-types";

export type { ArsipCategory, ArsipDoc, ArsipGroup } from "./laporan-types";

export const labelKategori = (category: ArsipCategory) => category.name;

/** Satu palet per kategori: latar sampul dan warna garis kontur. */
const PALETTE: Record<string, { bg: string; line: string }> = {
  "20000000-0000-4000-8000-000000000001": { bg: "#0B1B33", line: "#8FB0E8" },
  "20000000-0000-4000-8000-000000000002": { bg: "#0C2431", line: "#7FD1C4" },
  "20000000-0000-4000-8000-000000000003": { bg: "#0D2820", line: "#E8C468" },
  "20000000-0000-4000-8000-000000000004": { bg: "#12301F", line: "#9BD6A8" },
  "20000000-0000-4000-8000-000000000005": { bg: "#2A1A33", line: "#D5A8F0" },
  "20000000-0000-4000-8000-000000000006": { bg: "#1F2A33", line: "#A8C8F0" },
};

const DEFAULT_PALETTE = { bg: "#1F2A33", line: "#A8C8F0" };
export const paletteOf = (category: ArsipCategory) => PALETTE[category.id] ?? DEFAULT_PALETTE;

const API = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api").replace(/\/+$/, "");

/** Tautan unduhan langsung ke endpoint API (bukan path penyimpanan). */
export const downloadUrl = (id: string | number) => `${API}/documents/${id}/download`;

export const yearId = (year: number) => `arsip-${year}`;

/** Bentuk data yang dikirim server ke komponen client (sederhana dan serializable). */
export function toArsipDoc(document: PublicDocumentSummary): ArsipDoc {
  const sizeLabel = document.size < 1024 * 1024
    ? `${Math.round(document.size / 1024)} KB`
    : `${(document.size / (1024 * 1024)).toFixed(1)} MB`;

  return {
    id: document.id,
    title: document.title,
    category: document.category,
    coverImage: document.coverImage,
    sizeLabel,
    url: downloadUrl(document.id),
  };
}

export type PublishedPageQuery = {
  year?: number;
  categoryId?: string;
  q?: string;
  page?: number;
  limit?: number;
};

export async function fetchPublishedDocumentArchive(
  signal?: AbortSignal,
): Promise<PublishedDocumentArchive> {
  const response = await fetch(`${API}/documents/published/archive`, { signal });
  if (!response.ok) throw new Error("Arsip laporan gagal dimuat");
  return (await response.json()) as PublishedDocumentArchive;
}

export async function fetchPublishedDocumentPage(
  params: PublishedPageQuery,
  signal?: AbortSignal,
): Promise<PublishedDocumentPage> {
  const query = new URLSearchParams();
  if (params.year !== undefined) query.set("year", String(params.year));
  if (params.categoryId) query.set("categoryId", params.categoryId);
  if (params.q?.trim()) query.set("q", params.q.trim());
  query.set("page", String(params.page ?? 1));
  query.set("limit", String(params.limit ?? 12));

  const response = await fetch(`${API}/documents/published/items?${query}`, { signal });
  if (!response.ok) throw new Error("Daftar laporan gagal dimuat");
  return (await response.json()) as PublishedDocumentPage;
}

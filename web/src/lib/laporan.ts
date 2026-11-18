export type ArsipCategory = {
  id: string;
  name: string;
  slug: string;
  order: number;
};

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

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api";

/** Tautan unduhan langsung ke endpoint API (bukan path penyimpanan). */
export const downloadUrl = (id: string | number) => `${API}/documents/${id}/download`;

export const yearId = (year: number) => `arsip-${year}`;

/** Bentuk data yang dikirim server ke komponen client (sederhana dan serializable). */
export type ArsipDoc = { id: string; title: string; category: ArsipCategory; sizeLabel: string; url: string };
export type ArsipGroup = { year: number; docs: ArsipDoc[] };

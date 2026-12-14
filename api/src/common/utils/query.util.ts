/**
 * Mengubah parameter query (string) menjadi bilangan bulat positif.
 * Nilai kosong, bukan angka, nol, atau negatif memakai `fallback` (bukan NaN yang
 * membuat Prisma melempar error 500); hasil dibatasi maksimal `max`.
 */
export function positiveInt(
  value: string | undefined,
  fallback: number,
  max = 10_000,
): number {
  const n = Number.parseInt(value ?? '', 10);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(n, max);
}

/** Pencarian teks bebas: dirapikan dan dibatasi panjangnya agar tidak membebani database. */
export function searchTerm(value: string | undefined, max = 100): string | undefined {
  const text = value?.trim().slice(0, max);
  return text ? text : undefined;
}

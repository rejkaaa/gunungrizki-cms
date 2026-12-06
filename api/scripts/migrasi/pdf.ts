/**
 * Bantuan PDF untuk migrasi: temukan alamat PDF di isi artikel WordPress dan ganti elemen lamanya
 * (iframe, embed, object, atau tautan) dengan tautan aset PDF CMS, dalam bentuk yang sama
 * dengan hasil fitur "Add PDF" di editor:
 *   <p><a href="/page-assets/pdf/{id}/preview" target="_blank" rel="noopener noreferrer">PDF · {nama}</a></p>
 */

export type PetaPdf = Record<string, { assetId: string; filename: string }>;

const POLA_ELEMEN =
  /<(iframe|embed|object)\b[^>]*?\b(?:src|data)=["']([^"']+?\.pdf(?:[?#][^"']*)?)["'][^>]*>(?:\s*<\/\1>)?/gi;
const POLA_TAUTAN =
  /<a\b[^>]*?\bhref=["']([^"']+?\.pdf(?:[?#][^"']*)?)["'][^>]*>([\s\S]*?)<\/a>/gi;

/** Kunci seragam untuk satu alamat PDF. */
export function kunciPdf(url: string): string {
  return url.replace(/&amp;/g, '&').trim();
}

/** Semua alamat PDF (absolut) di isi artikel, tanpa duplikat. */
export function daftarPdf(html: string): string[] {
  const hasil = new Set<string>();
  for (const pola of [POLA_ELEMEN, POLA_TAUTAN]) {
    for (const m of html.matchAll(new RegExp(pola.source, pola.flags))) {
      const url = kunciPdf(m[pola === POLA_ELEMEN ? 2 : 1]);
      if (/^https?:\/\//i.test(url)) hasil.add(url);
    }
  }
  return [...hasil];
}

export function namaBerkas(url: string): string {
  try {
    const nama = decodeURIComponent(
      new URL(url).pathname.split('/').pop() ?? '',
    );
    return nama.toLowerCase().endsWith('.pdf')
      ? nama
      : `${nama || 'Dokumen'}.pdf`;
  } catch {
    return 'Dokumen.pdf';
  }
}

const esc = (teks: string) =>
  teks
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const href = (assetId: string) => `/page-assets/pdf/${assetId}/preview`;
const ATRIBUT = 'target="_blank" rel="noopener noreferrer"';

/**
 * Ganti elemen PDF lama dengan tautan aset. PDF yang tidak ada di peta dibiarkan apa adanya
 * (iframe nanti dibuang pembersih HTML; tautan tetap, dan dicatat di laporan kualitas).
 */
export function gantiPdf(html: string, peta: PetaPdf): string {
  const terganti = html.replace(
    POLA_ELEMEN,
    (utuh, _tag: string, url: string) => {
      const aset = peta[kunciPdf(url)];
      if (!aset) return utuh;
      return `<p><a href="${href(aset.assetId)}" ${ATRIBUT}>PDF · ${esc(aset.filename)}</a></p>`;
    },
  );
  return terganti.replace(POLA_TAUTAN, (utuh, url: string, isi: string) => {
    const aset = peta[kunciPdf(url)];
    if (!aset) return utuh;
    const teks = isi.replace(/<[^>]*>/g, '').trim()
      ? isi
      : `PDF · ${esc(aset.filename)}`;
    return `<a href="${href(aset.assetId)}" ${ATRIBUT}>${teks}</a>`;
  });
}

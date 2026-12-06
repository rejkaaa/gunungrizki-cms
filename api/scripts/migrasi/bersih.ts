/**
 * Pembersih isi artikel WordPress yang dipakai langkah 4. Fungsi murni, mudah diuji.
 */

/** Hapus class milik page builder (Avada/Fusion) dan bungkus div yang jadi kosong karenanya. */
export function buangSisaPageBuilder(html: string): string {
  let hasil = html.replace(
    /\sclass=("|')[^"']*\b(?:fusion|avada)[^"']*\1/gi,
    '',
  );
  // div kosong (tanpa teks, gambar, atau tautan) dibuang berulang sampai habis
  let sebelum: string;
  do {
    sebelum = hasil;
    hasil = hasil.replace(/<div\s*>\s*<\/div>/gi, '');
  } while (hasil !== sebelum);
  return hasil;
}

/**
 * Iframe tidak diizinkan di artikel CMS. PDF dan iframe lain diubah menjadi tautan biasa
 * ke alamat aslinya, supaya isinya tidak hilang diam-diam.
 */
export function ubahIframeKeTautan(html: string): string {
  return html.replace(
    /<iframe\b[^>]*?\bsrc=("|')([^"']+)\1[^>]*>\s*(?:<\/iframe>)?/gi,
    (_semua, _kutip: string, src: string) => {
      const url = src.startsWith('//') ? `https:${src}` : src;
      const label = /\.pdf(?:[?#]|$)/i.test(url)
        ? 'Buka dokumen (PDF)'
        : `Buka tautan (${new URL(url, 'https://x.invalid').hostname})`;
      return `<p><a href="${url}">${label}</a></p>`;
    },
  );
}

export const adaTautanPdf = (html: string) =>
  /href=("|')[^"']+\.pdf(?:[?#][^"']*)?\1/i.test(html);

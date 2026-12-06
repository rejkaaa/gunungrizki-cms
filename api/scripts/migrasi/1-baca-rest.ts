/**
 * Langkah 1 (alternatif dari 1-baca-wxr.ts): baca artikel langsung dari REST API WordPress.
 * Hasilnya `data/terurai.json` dengan bentuk yang sama, jadi langkah 2–5 memakainya apa adanya.
 *
 * Jalankan dari folder `api`:
 *   npm run migrasi:baca-rest
 *
 * Variabel lingkungan (semua opsional):
 *   WP_BASE_URL  default https://gunungrizki.co.id
 *   TAHUN        "2026" atau rentang "2024-2026". Kosong = semua tahun.
 *   BATAS        batasi jumlah artikel (untuk percobaan). Kosong = tanpa batas.
 *
 * Tanggal terbit memakai `date_gmt` WordPress, jadi tanggal asli terbawa ke `publishedAt`.
 * Tiap artikel mendapat tepat satu kategori CMS lewat `kategoriCms` di bawah.
 */
import * as fs from 'fs/promises';
import * as path from 'path';
import type { ItemWp } from './types';

const DATA_DIR = path.join(process.cwd(), 'scripts', 'migrasi', 'data');
const BASE = (process.env.WP_BASE_URL ?? 'https://gunungrizki.co.id').replace(
  /\/+$/,
  '',
);
const BATAS = Number(process.env.BATAS ?? 0);
const JEDA_MS = 120;

type PostWp = {
  id: number;
  slug: string;
  status: string;
  date_gmt: string;
  title: { rendered: string };
  content: { rendered: string };
  excerpt: { rendered: string };
  categories: number[];
  featured_media: number;
  _embedded?: { 'wp:featuredmedia'?: { id: number; source_url?: string }[] };
};

/** id lampiran WordPress -> URL berkas asli. */
type PetaGambarUtama = Map<number, string>;

// ---------------------------------------------------------------------------
// Pemetaan kategori WordPress -> kategori CMS
// ---------------------------------------------------------------------------

export const KATEGORI = {
  tips: 'Tips Finansial',
  event: 'Event & Kegiatan',
  penghargaan: 'Penghargaan',
  sejarah: 'Sejarah',
  karier: 'Karier',
  pengumuman: 'Pengumuman',
} as const;

const SLUG_EVENT = new Set([
  'event',
  'kegiatan',
  'banking-day',
  'gatering',
  'bwc',
  'malam-gemilang',
  'bazar',
  'pengundian-kredit',
]);

/**
 * Satu kategori CMS per artikel. Urutan prioritas:
 * penghargaan > sejarah > karier > judul berawalan "Pengumuman" > Literasi Keuangan
 * > kelompok event > sisanya (Artikel, Uncategorized) menjadi Tips Finansial.
 */
export function kategoriCms(slugWp: string[], judul: string): string {
  const ada = (s: string) => slugWp.includes(s);
  if (ada('penghargaan')) return KATEGORI.penghargaan;
  if (ada('sejarah')) return KATEGORI.sejarah;
  if (ada('career')) return KATEGORI.karier;
  if (/^\s*pengumuman\b/i.test(judul)) return KATEGORI.pengumuman;
  if (ada('literasi-keuangan')) return KATEGORI.tips;
  if (slugWp.some((s) => SLUG_EVENT.has(s))) return KATEGORI.event;
  return KATEGORI.tips;
}

// ---------------------------------------------------------------------------
// Pembersih teks
// ---------------------------------------------------------------------------

const ENTITAS: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  hellip: '…',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
};

export function dekodeEntitas(teks: string): string {
  return teks
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) =>
      String.fromCodePoint(parseInt(h, 16)),
    )
    .replace(/&([a-z]+);/gi, (m, n: string) => ENTITAS[n.toLowerCase()] ?? m);
}

function teksPolos(html: string): string {
  return dekodeEntitas(
    html
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]*>/g, ' '),
  )
    .replace(/\[[^\]]*\]/g, ' ') // sisa shortcode
    .replace(/\s+/g, ' ')
    .trim();
}

export function bersihkanRingkasan(html: string): string {
  return teksPolos(
    html.replace(/\[\s*(?:…|&hellip;|&#8230;|\.\.\.)\s*\]/gi, ''),
  );
}

/** Ringkasan dari WordPress; bila kosong, ambil awal isi artikel. */
export function ringkasan(excerptHtml: string, isiHtml: string): string {
  const dariWp = bersihkanRingkasan(excerptHtml);
  if (dariWp) return dariWp;
  const isi = teksPolos(isiHtml);
  if (isi.length <= 160) return isi;
  return `${isi.slice(0, 160).replace(/\s+\S*$/, '')}…`;
}

/** URL gambar di isi artikel, dikembalikan ke berkas asli (tanpa akhiran -300x200). */
export function gambarDalamIsi(html: string, base = BASE): string[] {
  const hasil = new Set<string>();
  const pola =
    /(?:src|data-orig-src|href)=["']([^"']+\/wp-content\/uploads\/[^"']+\.(?:jpe?g|png|webp|gif))["']/gi;
  for (const m of html.matchAll(pola)) {
    let url = m[1];
    if (url.startsWith('//')) url = `https:${url}`;
    else if (url.startsWith('/')) url = `${base}${url}`;
    hasil.add(url.replace(/-\d+x\d+(\.[a-z]+)$/i, '$1'));
  }
  return [...hasil];
}

function item(postType: string, wpId: string, attachmentUrl: string): ItemWp {
  return {
    wpId,
    title: '',
    slug: '',
    content: '',
    excerpt: '',
    status: 'inherit',
    postDate: '',
    postType,
    categories: [],
    attachmentUrl,
  };
}

export function ubahKeItem(
  post: PostWp,
  slugKategoriWp: string[],
  gambarUtama: PetaGambarUtama = new Map(),
  galeri: { id: number; url: string }[] = [],
  base = BASE,
): { artikel: ItemWp; lampiran: ItemWp[] } {
  const isi = post.content.rendered;
  const judul = dekodeEntitas(post.title.rendered).trim();
  const urlUtama =
    gambarUtama.get(post.featured_media) ??
    post._embedded?.['wp:featuredmedia']?.[0]?.source_url;
  const lampiran: ItemWp[] = [];

  if (urlUtama)
    lampiran.push(item('attachment', String(post.featured_media), urlUtama));

  // Foto tambahan = lampiran yang diunggah ke artikel ini, selain gambar utama.
  const fotoGaleri = galeri
    .filter((g) => g.id !== post.featured_media)
    .sort((a, b) => a.id - b.id);
  fotoGaleri.forEach((g) =>
    lampiran.push(item('attachment', String(g.id), g.url)),
  );

  gambarDalamIsi(isi, base).forEach((url, i) => {
    lampiran.push(item('attachment', `isi-${post.id}-${i + 1}`, url));
  });

  return {
    artikel: {
      wpId: String(post.id),
      title: judul,
      slug: post.slug,
      content: isi,
      excerpt: ringkasan(post.excerpt.rendered, isi),
      status: post.status,
      // date_gmt tanpa zona waktu: tambahkan Z agar terbaca UTC, bukan zona komputer.
      postDate: `${post.date_gmt}Z`,
      postType: 'post',
      categories: [kategoriCms(slugKategoriWp, judul)],
      thumbnailId: urlUtama ? String(post.featured_media) : undefined,
      galeriIds: fotoGaleri.map((g) => String(g.id)),
    },
    lampiran,
  };
}

// ---------------------------------------------------------------------------
// Pengambilan data
// ---------------------------------------------------------------------------

const jeda = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** fetch dengan 3 kali percobaan ulang untuk galat jaringan dan 5xx. */
async function ambil(url: string): Promise<Response> {
  let galat: unknown;
  for (let percobaan = 1; percobaan <= 3; percobaan++) {
    try {
      const res = await fetch(url);
      if (res.status < 500) return res;
      galat = new Error(`HTTP ${res.status}`);
    } catch (e) {
      galat = e;
    }
    await jeda(1000 * percobaan);
  }
  throw galat instanceof Error ? galat : new Error(String(galat));
}

function rentangTahun(): { after?: string; before?: string; label: string } {
  const teks = (process.env.TAHUN ?? '').trim();
  if (!teks) return { label: 'semua tahun' };
  const m = /^(\d{4})(?:\s*-\s*(\d{4}))?$/.exec(teks);
  if (!m)
    throw new Error(
      `TAHUN tidak valid: "${teks}". Contoh: 2026 atau 2024-2026`,
    );
  const awal = Number(m[1]);
  const akhir = Number(m[2] ?? m[1]);
  if (akhir < awal)
    throw new Error('TAHUN: tahun akhir lebih kecil dari tahun awal');
  return {
    after: `${awal}-01-01T00:00:00`,
    before: `${akhir + 1}-01-01T00:00:00`,
    label: awal === akhir ? String(awal) : `${awal}–${akhir}`,
  };
}

async function ambilKategoriWp(): Promise<Map<number, string>> {
  const res = await ambil(
    `${BASE}/wp-json/wp/v2/categories?per_page=100&_fields=id,slug`,
  );
  if (!res.ok)
    throw new Error(`HTTP ${res.status} saat mengambil daftar kategori`);
  const data = (await res.json()) as { id: number; slug: string }[];
  return new Map(data.map((c) => [c.id, c.slug]));
}

async function ambilSemuaArtikel(): Promise<PostWp[]> {
  const { after, before } = rentangTahun();
  const params = new URLSearchParams({
    per_page: '100',
    orderby: 'date',
    order: 'desc',
    status: 'publish',
    _fields:
      'id,slug,status,date_gmt,title,content,excerpt,categories,featured_media',
  });
  if (after) params.set('after', after);
  if (before) params.set('before', before);

  const hasil: PostWp[] = [];
  for (let halaman = 1; ; halaman++) {
    params.set('page', String(halaman));
    const res = await ambil(`${BASE}/wp-json/wp/v2/posts?${params}`);
    if (res.status === 400 && halaman > 1) break; // melewati halaman terakhir
    if (!res.ok)
      throw new Error(`HTTP ${res.status} untuk artikel halaman ${halaman}`);
    const data = (await res.json()) as PostWp[];
    hasil.push(...data);
    const totalHalaman = Number(res.headers.get('x-wp-totalpages') ?? 0);
    console.log(
      `  halaman ${halaman}${totalHalaman ? `/${totalHalaman}` : ''}: ${hasil.length} artikel`,
    );
    if (data.length < 100 || (totalHalaman && halaman >= totalHalaman)) break;
    if (BATAS > 0 && hasil.length >= BATAS) break;
    await jeda(JEDA_MS);
  }
  return BATAS > 0 ? hasil.slice(0, BATAS) : hasil;
}

/** Gambar utama diambil per id; _embed tidak selalu dikirim oleh situs ini. */
async function ambilGambarUtama(ids: number[]): Promise<PetaGambarUtama> {
  const peta: PetaGambarUtama = new Map();
  const unik = [...new Set(ids.filter((id) => id > 0))];
  for (let i = 0; i < unik.length; i += 50) {
    const params = new URLSearchParams({
      include: unik.slice(i, i + 50).join(','),
      per_page: '50',
      _fields: 'id,source_url',
    });
    const res = await ambil(`${BASE}/wp-json/wp/v2/media?${params}`);
    if (!res.ok)
      throw new Error(`HTTP ${res.status} saat mengambil gambar utama`);
    for (const m of (await res.json()) as {
      id: number;
      source_url?: string;
    }[]) {
      if (m.source_url) peta.set(m.id, m.source_url);
    }
    await jeda(JEDA_MS);
  }
  return peta;
}

/** Semua foto yang diunggah ke satu artikel (induk = id artikel). */
async function ambilGaleri(
  postId: number,
): Promise<{ id: number; url: string }[]> {
  const params = new URLSearchParams({
    parent: String(postId),
    per_page: '100',
    _fields: 'id,source_url,mime_type',
  });
  const res = await ambil(`${BASE}/wp-json/wp/v2/media?${params}`);
  if (!res.ok)
    throw new Error(
      `HTTP ${res.status} saat mengambil galeri artikel ${postId}`,
    );
  const data = (await res.json()) as {
    id: number;
    source_url?: string;
    mime_type?: string;
  }[];
  return data
    .filter((m) => m.source_url && (m.mime_type ?? '').startsWith('image/'))
    .map((m) => ({ id: m.id, url: m.source_url as string }));
}

const hitung = <T>(daftar: T[], kunci: (x: T) => string) =>
  daftar.reduce<Record<string, number>>((acc, x) => {
    const k = kunci(x);
    acc[k] = (acc[k] ?? 0) + 1;
    return acc;
  }, {});

async function main() {
  const { label } = rentangTahun();
  console.log(`Membaca artikel (${label}) dari ${BASE}`);

  const peta = await ambilKategoriWp();
  const posts = await ambilSemuaArtikel();
  console.log(`\n${posts.length} artikel ditemukan. Mengambil gambar utama…`);
  const gambarUtama = await ambilGambarUtama(
    posts.map((p) => p.featured_media),
  );

  const semua = new Map<string, ItemWp>();
  const lampiran = new Map<string, ItemWp>();
  const tanpaKategori: string[] = [];

  for (const [i, post] of posts.entries()) {
    if (semua.has(String(post.id))) continue;
    const slugWp = post.categories
      .map((id) => peta.get(id))
      .filter((s): s is string => Boolean(s));
    if (slugWp.length === 0) tanpaKategori.push(post.slug);

    const galeri = await ambilGaleri(post.id);
    const { artikel, lampiran: lamp } = ubahKeItem(
      post,
      slugWp,
      gambarUtama,
      galeri,
    );
    semua.set(artikel.wpId, artikel);
    lamp.forEach((l) => lampiran.set(l.attachmentUrl as string, l));

    if ((i + 1) % 25 === 0 || i === posts.length - 1) {
      console.log(
        `  [${i + 1}/${posts.length}] ${artikel.postDate.slice(0, 10)}  ${artikel.slug}`,
      );
    }
    await jeda(JEDA_MS);
  }

  const artikel = [...semua.values()];
  const keluaran = [...artikel, ...lampiran.values()];
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(
    path.join(DATA_DIR, 'terurai.json'),
    JSON.stringify(keluaran, null, 2),
  );

  console.log(
    '\nRingkasan per kategori CMS:',
    hitung(artikel, (a) => a.categories[0]),
  );
  console.log(
    'Ringkasan per tahun:',
    hitung(artikel, (a) => a.postDate.slice(0, 4)),
  );
  if (tanpaKategori.length) {
    console.log(
      `${tanpaKategori.length} artikel tanpa kategori WordPress (masuk ${KATEGORI.tips}).`,
    );
  }
  console.log(
    `\n${artikel.length} artikel dan ${lampiran.size} gambar ditulis ke data/terurai.json`,
  );
  console.log(
    'Waktu terbit memakai date_gmt. Periksa ringkasan di atas sebelum lanjut ke langkah 2.',
  );
}

if (require.main === module) {
  main().catch((error) => {
    console.error('Gagal membaca REST WordPress:', error);
    process.exitCode = 1;
  });
}

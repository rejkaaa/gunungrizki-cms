/**
 * Langkah 7: impor PDF laporan dari media library WordPress ke tabel `documents` CMS.
 * Memakai DocumentsService, jadi berkas disimpan di folder upload yang sama dan tercatat di audit log.
 *
 * Aman dijalankan berulang: PDF yang sudah tercatat di peta-laporan.json dan masih ada
 * di database dilewati. Hanya PDF baru yang diproses.
 *
 *   npm run migrasi:impor-laporan                      # simulasi: tulis ringkasan, TIDAK menyentuh DB
 *   npm run migrasi:impor-laporan -- --tulis           # impor sungguhan sebagai DRAFT
 *   npm run migrasi:impor-laporan -- --tulis --publish # impor sungguhan dan langsung terbit
 *
 * Variabel lingkungan:
 *   MIGRASI_USER_ID  (wajib untuk --tulis) ID user Admin sebagai pengunggah
 *   WP_URL           (opsional) default https://gunungrizki.co.id
 */
import { NestFactory } from '@nestjs/core';
import { PostStatus } from '@prisma/client';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { DocumentsService } from '../../src/modules/documents/documents.service';
import { DocumentCategoriesService } from '../../src/modules/document-categories/document-categories.service';
import { MAX_PDF_SIZE } from '../../src/modules/documents/documents.constants';
import * as fs from 'fs/promises';
import * as path from 'path';

const DATA_DIR = path.join(process.cwd(), 'scripts', 'migrasi', 'data');
const WP_URL = (process.env.WP_URL ?? 'https://gunungrizki.co.id').replace(
  /\/$/,
  '',
);
const TULIS = process.argv.includes('--tulis');
const TERBIT = process.argv.includes('--publish');

/** Judul harus mengandung salah satu kata ini agar dianggap laporan. */
const KATA_LAPORAN = /publikasi|laporan|annual report|keuangan|tahunan/i;
/** Kategori ditentukan dari judul; urutan menentukan prioritas. */
const ATURAN_KATEGORI: { pola: RegExp; nama: string }[] = [
  { pola: /annual report|tahunan/i, nama: 'Laporan Tahunan' },
  { pola: /.*/, nama: 'Laporan Publikasi' },
];

type MediaWp = {
  id: number;
  date: string;
  title: { rendered: string };
  source_url: string;
  mime_type: string;
  media_details?: { filesize?: number };
};
type PetaLaporan = Record<
  string,
  { documentId: string; url: string; title: string }
>;
type Kandidat = {
  wpId: number;
  url: string;
  judulAsli: string;
  judul: string;
  tahun: number;
  kategori: string;
  ukuran?: number;
  tanggal: string;
  ragu: boolean;
};

const jeda = (ms: number) => new Promise((r) => setTimeout(r, ms));

function decodeEntitas(teks: string): string {
  return teks
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
}

/** Merapikan judul bawaan WordPress tanpa mengubah maknanya. */
export function rapikanJudul(mentah: string): string {
  let t = decodeEntitas(mentah)
    .replace(/^\s*web\s+GR\s*[_\-–|]*\s*/i, ' ')
    .replace(/\s*[_\-–|]+\s*BPR Gunung Rizki\s*$/i, ' ')
    .replace(/\d{8}[_\s]?\d{5,}/g, ' ') // kode seperti 20261027_18062592 (bisa menempel di kata)
    .replace(/\d{8,}/g, ' ')
    .replace(/[_]+/g, ' ')
    .replace(/\bA4\b/gi, ' ')
    .replace(/\b\d+\s?DPI\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (t && t === t.toUpperCase()) {
    t = t.toLowerCase().replace(/(^|\s)(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
  }
  return t.slice(0, 200);
}

export function tentukanTahun(judul: string, tanggal: string): number {
  const dariJudul = judul.match(/\b(20\d{2})\b/);
  return dariJudul ? Number(dariJudul[1]) : new Date(tanggal).getFullYear();
}

export function tentukanKategori(judul: string): string {
  return ATURAN_KATEGORI.find((a) => a.pola.test(judul))!.nama;
}

async function ambil(url: string): Promise<Response> {
  let galat: unknown;
  for (let percobaan = 1; percobaan <= 3; percobaan++) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
      if (res.status < 500) throw new Error(`HTTP ${res.status}`);
      galat = new Error(`HTTP ${res.status}`);
    } catch (e) {
      galat = e;
      if (e instanceof Error && /^HTTP 4/.test(e.message)) throw e;
    }
    await jeda(1000 * percobaan);
  }
  throw galat instanceof Error ? galat : new Error(String(galat));
}

async function bacaSemuaPdf(): Promise<MediaWp[]> {
  const hasil: MediaWp[] = [];
  let halaman = 1;
  let total = 1;
  do {
    const res = await ambil(
      `${WP_URL}/wp-json/wp/v2/media?mime_type=application/pdf&per_page=100&orderby=date&order=desc&page=${halaman}`,
    );
    total = Number(res.headers.get('x-wp-totalpages') ?? 1);
    hasil.push(...((await res.json()) as MediaWp[]));
    halaman++;
  } while (halaman <= total);
  return hasil;
}

async function bacaPeta(): Promise<PetaLaporan> {
  try {
    return JSON.parse(
      await fs.readFile(path.join(DATA_DIR, 'peta-laporan.json'), 'utf-8'),
    );
  } catch {
    return {};
  }
}

async function main() {
  const userId = process.env.MIGRASI_USER_ID;
  if (TULIS && !userId)
    throw new Error('MIGRASI_USER_ID wajib diisi dengan ID user Admin');
  if (TERBIT && !TULIS) throw new Error('--publish hanya berlaku bersama --tulis');

  await fs.mkdir(DATA_DIR, { recursive: true });
  console.log(`Membaca media PDF dari ${WP_URL} ...`);
  const semua = await bacaSemuaPdf();
  console.log(`${semua.length} PDF ditemukan di media library.`);

  const dilewati: { wpId: number; judul: string; alasan: string }[] = [];
  const kandidat: Kandidat[] = [];
  for (const m of semua) {
    const judulAsli = decodeEntitas(m.title.rendered);
    if (!KATA_LAPORAN.test(judulAsli)) {
      dilewati.push({ wpId: m.id, judul: judulAsli, alasan: 'bukan laporan (judul tidak cocok)' });
      continue;
    }
    const judul = rapikanJudul(judulAsli);
    if (judul.length < 3) {
      dilewati.push({ wpId: m.id, judul: judulAsli, alasan: 'judul terlalu pendek setelah dirapikan' });
      continue;
    }
    kandidat.push({
      wpId: m.id,
      url: m.source_url,
      judulAsli,
      judul,
      tahun: tentukanTahun(judul, m.date),
      kategori: tentukanKategori(judul),
      ukuran: m.media_details?.filesize,
      tanggal: m.date,
      ragu: !/\b20\d{2}\b/.test(judul),
    });
  }
  console.log(`${kandidat.length} dianggap laporan, ${dilewati.length} dilewati.`);

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  const prisma = app.get(PrismaService);
  const dokumen = app.get(DocumentsService);
  const kategoriLayanan = app.get(DocumentCategoriesService);

  try {
    const kategoriAda = await prisma.documentCategory.findMany({
      orderBy: { order: 'asc' },
    });
    console.log(
      `Kategori di database: ${kategoriAda.map((k) => k.name).join(', ') || '(belum ada)'}`,
    );
    const cariKategori = (nama: string) =>
      kategoriAda.find((k) => k.name.toLowerCase() === nama.toLowerCase());

    const peta = await bacaPeta();
    const adaDoc = new Set(
      (
        await prisma.document.findMany({
          where: { deletedAt: null },
          select: { id: true },
        })
      ).map((d) => d.id),
    );
    const baru = kandidat.filter(
      (k) => !(peta[k.wpId] && adaDoc.has(peta[k.wpId].documentId)),
    );

    const ringkasan = {
      sumber: WP_URL,
      mode: TULIS ? (TERBIT ? 'tulis + terbit' : 'tulis (draft)') : 'simulasi',
      kategoriDibuat: [
        ...new Set(
          baru.filter((k) => !cariKategori(k.kategori)).map((k) => k.kategori),
        ),
      ],
      akanDiimpor: baru.map((k) => ({
        wpId: k.wpId,
        judul: k.judul,
        judulAsli: k.judulAsli,
        tahun: k.tahun,
        kategori: k.kategori,
        ukuranMB: k.ukuran ? +(k.ukuran / 1048576).toFixed(1) : null,
        perluDicek: k.ragu ? 'tahun diambil dari tanggal unggah' : undefined,
      })),
      sudahAda: kandidat.length - baru.length,
      dilewati,
    };
    await fs.writeFile(
      path.join(DATA_DIR, 'ringkasan-laporan.json'),
      JSON.stringify(ringkasan, null, 2),
    );

    if (!TULIS) {
      console.log(
        `\nSIMULASI: ${baru.length} laporan akan diimpor, ${ringkasan.sudahAda} sudah ada.` +
          (ringkasan.kategoriDibuat.length
            ? ` Kategori baru: ${ringkasan.kategoriDibuat.join(', ')}.`
            : ''),
      );
      console.log('Lihat scripts/migrasi/data/ringkasan-laporan.json, lalu jalankan lagi dengan --tulis.');
      return;
    }

    const gagal: { wpId: number; url: string; alasan: string }[] = [];
    for (const [i, k] of baru.entries()) {
      try {
        let kategori = cariKategori(k.kategori);
        if (!kategori) {
          const dibuat = await kategoriLayanan.create({ name: k.kategori }, userId!);
          kategori = await prisma.documentCategory.findUniqueOrThrow({
            where: { id: dibuat.id },
          });
          kategoriAda.push(kategori);
        }
        const buffer = Buffer.from(await (await ambil(k.url)).arrayBuffer());
        if (buffer.length > MAX_PDF_SIZE) throw new Error('lebih dari 25 MB');
        const filename = decodeURIComponent(k.url.split('/').pop() ?? `${k.wpId}.pdf`);
        const doc = await dokumen.create(
          {
            fieldname: 'file',
            originalname: filename,
            encoding: '7bit',
            mimetype: 'application/pdf',
            size: buffer.length,
            buffer,
          } as Express.Multer.File,
          {
            title: k.judul,
            categoryId: kategori.id,
            year: k.tahun,
            status: TERBIT ? PostStatus.PUBLISHED : PostStatus.DRAFT,
          },
          userId!,
        );
        if (TERBIT) {
          await prisma.document.update({
            where: { id: doc.id },
            data: { publishedAt: new Date(k.tanggal) },
          });
        }
        peta[k.wpId] = { documentId: doc.id, url: k.url, title: k.judul };
        await fs.writeFile(
          path.join(DATA_DIR, 'peta-laporan.json'),
          JSON.stringify(peta, null, 2),
        );
        console.log(`[${i + 1}/${baru.length}] OK ${k.judul} (${k.tahun}, ${k.kategori})`);
      } catch (error) {
        const alasan = error instanceof Error ? error.message : String(error);
        gagal.push({ wpId: k.wpId, url: k.url, alasan });
        console.warn(`[${i + 1}/${baru.length}] GAGAL ${k.judulAsli}: ${alasan}`);
      }
      await jeda(300);
    }
    await fs.writeFile(
      path.join(DATA_DIR, 'laporan-gagal.json'),
      JSON.stringify(gagal, null, 2),
    );
    console.log(
      `\nSelesai: ${baru.length - gagal.length} berhasil, ${gagal.length} gagal` +
        (gagal.length ? ' (lihat laporan-gagal.json; jalankan ulang untuk mencoba lagi).' : '.'),
    );
  } finally {
    await app.close();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

/**
 * Langkah 3b: unggah PDF yang dipakai artikel WordPress sebagai aset PDF CMS (page_assets).
 * Jalankan setelah langkah 1 dan sebelum langkah 4. Aman diulang: PDF yang sudah tercatat
 * di peta-pdf.json dan masih ada di database dilewati.
 *
 *   npm run migrasi:impor-pdf
 */
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { PageAssetsService } from '../../src/modules/page-assets/page-assets.service';
import { MAX_PAGE_PDF_SIZE } from '../../src/modules/page-assets/page-assets.constants';
import * as fs from 'fs/promises';
import * as path from 'path';
import { daftarPdf, namaBerkas, type PetaPdf } from './pdf';
import type { ItemWp } from './types';

const DATA_DIR = path.join(process.cwd(), 'scripts', 'migrasi', 'data');
const jeda = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function unduh(url: string): Promise<Buffer> {
  let galat: unknown;
  for (let percobaan = 1; percobaan <= 3; percobaan++) {
    try {
      const res = await fetch(url);
      if (res.ok) return Buffer.from(await res.arrayBuffer());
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

async function main() {
  const userId = process.env.MIGRASI_USER_ID;
  if (!userId)
    throw new Error('MIGRASI_USER_ID wajib diisi dengan ID user Admin');

  const sumber = JSON.parse(
    await fs.readFile(path.join(DATA_DIR, 'terurai.json'), 'utf-8'),
  ) as ItemWp[];
  const urls = [
    ...new Set(
      sumber
        .filter((i) => i.postType === 'post')
        .flatMap((i) => daftarPdf(i.content)),
    ),
  ];
  console.log(`${urls.length} PDF ditemukan di isi artikel.`);

  let peta: PetaPdf = {};
  try {
    peta = JSON.parse(
      await fs.readFile(path.join(DATA_DIR, 'peta-pdf.json'), 'utf-8'),
    );
  } catch {
    // belum ada peta sebelumnya
  }

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  const layanan = app.get(PageAssetsService);
  const prisma = app.get(PrismaService);
  const gagal: { url: string; alasan: string }[] = [];

  try {
    const ada = new Set(
      (await prisma.pageAsset.findMany({ select: { id: true } })).map(
        (a) => a.id,
      ),
    );
    for (const [i, url] of urls.entries()) {
      if (peta[url] && ada.has(peta[url].assetId)) continue;
      try {
        const buffer = await unduh(url);
        if (buffer.length > MAX_PAGE_PDF_SIZE)
          throw new Error('lebih dari 25 MB');
        const filename = namaBerkas(url);
        const aset = await layanan.uploadPdf(
          {
            fieldname: 'file',
            originalname: filename,
            encoding: '7bit',
            mimetype: 'application/pdf',
            size: buffer.length,
            buffer,
          } as Express.Multer.File,
          userId,
        );
        peta[url] = { assetId: aset.id, filename: aset.filename };
        await fs.writeFile(
          path.join(DATA_DIR, 'peta-pdf.json'),
          JSON.stringify(peta, null, 2),
        );
        console.log(`[${i + 1}/${urls.length}] OK ${filename}`);
      } catch (error) {
        const alasan = error instanceof Error ? error.message : String(error);
        gagal.push({ url, alasan });
        console.warn(`[${i + 1}/${urls.length}] GAGAL ${url}: ${alasan}`);
      }
      await jeda(300);
    }
  } finally {
    await app.close();
  }

  await fs.writeFile(
    path.join(DATA_DIR, 'pdf-gagal.json'),
    JSON.stringify(gagal, null, 2),
  );
  console.log(
    `Selesai. Berhasil/sudah ada: ${urls.length - gagal.length}. Gagal: ${gagal.length}.`,
  );
  if (gagal.length)
    console.log(`Rincian: ${path.join(DATA_DIR, 'pdf-gagal.json')}`);
}

main().catch((error) => {
  console.error('Gagal mengimpor PDF:', error);
  process.exitCode = 1;
});

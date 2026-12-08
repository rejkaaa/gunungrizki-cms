import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { slugify } from '../../src/common/utils/slug.util';
import * as fs from 'fs/promises';
import * as path from 'path';
import type { ItemWp, PetaMedia } from './types';

const DATA_DIR = path.join(process.cwd(), 'scripts', 'migrasi', 'data');

/**
 * Diagnosa galeri: menelusuri foto tambahan tiap artikel dari data WordPress sampai ke database,
 * dan menunjukkan di tahap mana foto hilang. Hanya membaca, tidak mengubah apa pun.
 */
async function main() {
  const sumber = JSON.parse(
    await fs.readFile(path.join(DATA_DIR, 'terurai.json'), 'utf-8'),
  ) as ItemWp[];
  const peta = JSON.parse(
    await fs.readFile(path.join(DATA_DIR, 'peta-media.json'), 'utf-8'),
  ) as Record<string, PetaMedia>;
  const urlById = Object.fromEntries(
    sumber
      .filter((i) => i.postType === 'attachment' && i.attachmentUrl)
      .map((i) => [i.wpId, i.attachmentUrl as string]),
  );

  const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
  const prisma = app.get(PrismaService);
  try {
    const mediaAda = new Set((await prisma.media.findMany({ select: { id: true } })).map((m) => m.id));
    const artikel = sumber.filter((i) => i.postType === 'post');
    const total = { sumber: 0, diPeta: 0, diMedia: 0, diDb: 0 };
    let tanpaKolom = 0;
    let tanpaPost = 0;
    const baris: string[] = [];

    for (const item of artikel) {
      if (item.galeriIds === undefined) tanpaKolom += 1;
      const ids = item.galeriIds ?? [];
      const diPeta = ids.filter((id) => peta[urlById[id]]?.mediaId);
      const diMedia = diPeta.filter((id) => mediaAda.has(peta[urlById[id]].mediaId));
      const post = await prisma.post.findUnique({
        where: { slug: slugify(item.slug || item.title) },
        select: { id: true },
      });
      if (!post) tanpaPost += 1;
      const diDb = post ? await prisma.postMedia.count({ where: { postId: post.id } }) : 0;
      total.sumber += ids.length;
      total.diPeta += diPeta.length;
      total.diMedia += diMedia.length;
      total.diDb += diDb;
      if (ids.length !== diDb)
        baris.push(`  ${item.slug}: WordPress ${ids.length} | terunduh ${diPeta.length} | ada di Media ${diMedia.length} | galeri CMS ${diDb}`);
    }

    console.log(`Artikel di data: ${artikel.length}`);
    console.log(`Foto galeri di data WordPress : ${total.sumber}`);
    console.log(`  ... sudah punya peta media  : ${total.diPeta}`);
    console.log(`  ... ada di tabel Media      : ${total.diMedia}`);
    console.log(`  ... tersimpan di galeri CMS : ${total.diDb}`);
    if (baris.length) {
      console.log(`\nArtikel yang jumlahnya tidak cocok (${baris.length}):`);
      baris.slice(0, 30).forEach((b) => console.log(b));
    }

    console.log('\nKesimpulan:');
    if (tanpaKolom === artikel.length)
      console.log('- terurai.json dibuat sebelum fitur galeri ada. Jalankan ulang langkah 1, 2, 3, 4.');
    else if (total.sumber === 0)
      console.log('- Data WordPress tidak memuat foto galeri sama sekali. Jalankan ulang langkah 1 (cek koneksi ke WordPress).');
    else if (total.diPeta < total.sumber)
      console.log('- Foto galeri ada di data tetapi belum terunduh/terimpor. Jalankan ulang langkah 2 dan 3.');
    else if (total.diMedia < total.diPeta)
      console.log('- peta-media.json memuat media yang sudah tidak ada di database. Hapus peta-media.json, lalu jalankan ulang langkah 2, 3, 4.');
    else if (total.diDb < total.diMedia)
      console.log('- Semua bahan siap, hanya langkah 4 belum dijalankan setelahnya. Jalankan langkah 4 lagi.');
    else console.log('- Galeri sudah lengkap di database. Bila CMS masih kosong, muat ulang halaman editor.');
    if (tanpaPost) console.log(`- ${tanpaPost} artikel belum ada di database (langkah 4 belum menjangkaunya).`);
  } finally {
    await app.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

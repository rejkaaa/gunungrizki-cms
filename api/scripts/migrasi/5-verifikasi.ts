import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import * as fs from 'fs/promises';
import * as path from 'path';
import type { ItemWp } from './types';

const DATA_DIR = path.join(process.cwd(), 'scripts', 'migrasi', 'data');

async function main() {
  const sumber = JSON.parse(
    await fs.readFile(path.join(DATA_DIR, 'terurai.json'), 'utf-8'),
  ) as ItemWp[];
  const artikelSumber = sumber.filter(
    (item) => item.postType === 'post' && item.status === 'publish',
  );

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  const prisma = app.get(PrismaService);

  try {
    const [artikelTujuan, halamanTujuan, mediaTujuan, dokumenTujuan] =
      await Promise.all([
        prisma.post.count({
          where: { status: 'PUBLISHED', deletedAt: null },
        }),
        prisma.page.count({ where: { deletedAt: null } }),
        prisma.media.count(),
        prisma.document.count({ where: { deletedAt: null } }),
      ]);

    console.log(`Artikel sumber publish: ${artikelSumber.length}`);
    console.log(`Artikel tujuan publish: ${artikelTujuan}`);
    console.log(`Halaman tujuan: ${halamanTujuan}`);
    console.log(`Media tujuan: ${mediaTujuan}`);
    console.log(`Dokumen tujuan: ${dokumenTujuan}`);

    const tertinggal = await prisma.post.findMany({
      where: {
        OR: [
          { content: { contains: 'wp-content/uploads' } },
          { content: { contains: 'wp-includes' } },
        ],
      },
      select: { id: true, title: true },
    });

    if (tertinggal.length > 0) {
      console.warn(`${tertinggal.length} artikel masih memuat URL WordPress:`);
      tertinggal.forEach((post) => console.warn(`  - ${post.title}`));
    } else {
      console.log('Tidak ada URL WordPress yang tertinggal di isi artikel.');
    }

    const tanpaGambar = await prisma.post.count({
      where: {
        featuredImageId: null,
        status: 'PUBLISHED',
        deletedAt: null,
      },
    });
    console.log(`Artikel publish tanpa gambar utama: ${tanpaGambar}`);
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error('Gagal memverifikasi migrasi:', error);
  process.exitCode = 1;
});

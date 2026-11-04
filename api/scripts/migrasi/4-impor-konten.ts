import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { cleanHtml } from '../../src/common/utils/sanitize.util';
import { slugify } from '../../src/common/utils/slug.util';
import * as fs from 'fs/promises';
import * as path from 'path';
import type { ItemWp, PetaMedia } from './types';

const DATA_DIR = path.join(process.cwd(), 'scripts', 'migrasi', 'data');

function bersihkanShortcode(html: string) {
  return html
    .replace(/\[caption[^\]]*\](.*?)\[\/caption\]/gs, '$1')
    .replace(/\[gallery[^\]]*\]/g, '')
    .replace(/\[\/?vc_[^\]]*\]/g, '')
    .replace(/\[[^\]]+\]/g, '');
}

function ubahParagraf(html: string) {
  if (/<[a-z][\s\S]*>/i.test(html)) return html;
  return html
    .trim()
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((paragraf) => `<p>${paragraf.trim()}</p>`)
    .join('\n');
}

function gantiUrlGambar(html: string, peta: Record<string, PetaMedia>) {
  let hasil = html;
  const siteUrl = process.env.SITE_URL ?? 'http://localhost:3001';

  for (const [urlLama, info] of Object.entries(peta)) {
    const dasar = urlLama.replace(/\.(jpg|jpeg|png|webp)$/i, '');
    const pola = new RegExp(
      `${dasar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(-\\d+x\\d+)?\\.(jpg|jpeg|png|webp)`,
      'gi',
    );
    hasil = hasil.replace(pola, `${siteUrl}${info.urlBaru}`);
  }

  return hasil;
}

async function main() {
  const userId = process.env.MIGRASI_USER_ID;
  if (!userId) {
    throw new Error('MIGRASI_USER_ID wajib diisi dengan ID user Admin');
  }

  const sumber = JSON.parse(
    await fs.readFile(path.join(DATA_DIR, 'terurai.json'), 'utf-8'),
  ) as ItemWp[];
  const peta = JSON.parse(
    await fs.readFile(path.join(DATA_DIR, 'peta-media.json'), 'utf-8'),
  ) as Record<string, PetaMedia>;
  const urlAttachmentByWpId = Object.fromEntries(
    sumber
      .filter((item) => item.postType === 'attachment' && item.attachmentUrl)
      .map((item) => [item.wpId, item.attachmentUrl as string]),
  );

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  const prisma = app.get(PrismaService);

  try {
    const artikel = sumber.filter((item) => item.postType === 'post');
    let dibuatAtauDiperbarui = 0;

    for (const item of artikel) {
      const slug = slugify(item.slug || item.title);
      if (!slug) continue;

      const kategori = item.categories[0]
        ? await prisma.category.upsert({
            where: { slug: slugify(item.categories[0]) },
            update: { name: item.categories[0] },
            create: {
              name: item.categories[0],
              slug: slugify(item.categories[0]),
            },
          })
        : null;

      const content = cleanHtml(
        ubahParagraf(
          gantiUrlGambar(bersihkanShortcode(item.content), peta),
        ),
      );
      const status = item.status === 'publish' ? 'PUBLISHED' : 'DRAFT';
      const urlGambarUtama = item.thumbnailId
        ? urlAttachmentByWpId[item.thumbnailId]
        : undefined;
      const featuredImageId = urlGambarUtama
        ? peta[urlGambarUtama]?.mediaId
        : undefined;

      await prisma.post.upsert({
        where: { slug },
        update: {
          title: item.title,
          excerpt: item.excerpt || null,
          content,
          status,
          categoryId: kategori?.id ?? null,
          featuredImageId: featuredImageId ?? null,
          publishedAt: status === 'PUBLISHED' ? new Date(item.postDate) : null,
        },
        create: {
          title: item.title,
          slug,
          excerpt: item.excerpt || null,
          content,
          status,
          publishedAt: status === 'PUBLISHED' ? new Date(item.postDate) : null,
          authorId: userId,
          categoryId: kategori?.id ?? null,
          featuredImageId: featuredImageId ?? null,
        },
      });

      dibuatAtauDiperbarui += 1;
    }

    console.log(`Artikel dibuat/diperbarui: ${dibuatAtauDiperbarui}`);
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error('Gagal mengimpor konten:', error);
  process.exitCode = 1;
});

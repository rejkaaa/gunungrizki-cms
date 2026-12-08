import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../src/app.module';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../src/prisma/prisma.service';
import { cleanHtml } from '../../src/common/utils/sanitize.util';
import { slugify } from '../../src/common/utils/slug.util';
import * as fs from 'fs/promises';
import * as path from 'path';
import {
  adaTautanPdf,
  buangSisaPageBuilder,
  ubahIframeKeTautan,
} from './bersih';
import { daftarPdf, gantiPdf, type PetaPdf } from './pdf';
import type { ItemWp, PetaMedia } from './types';

const DATA_DIR = path.join(process.cwd(), 'scripts', 'migrasi', 'data');

/**
 * Cara menyimpan kategori artikel mengikuti skema database yang sedang dipakai:
 * satu kolom `categoryId`, relasi banyak-ke-banyak implisit, atau tabel penghubung sendiri.
 */
const bidangPost =
  Prisma.dmmf.datamodel.models.find((m) => m.name === 'Post')?.fields ?? [];
const relasiKategori = bidangPost.find((f) => f.name === 'categories');
const kolomKategori = bidangPost.some((f) => f.name === 'categoryId');

function dataKategori(
  kategoriId: string | null,
  mode: 'create' | 'update',
): Record<string, unknown> {
  if (!kategoriId) return kolomKategori ? { categoryId: null } : {};
  if (relasiKategori) {
    if (relasiKategori.type === 'Category') {
      // banyak-ke-banyak implisit
      return {
        categories:
          mode === 'create'
            ? { connect: [{ id: kategoriId }] }
            : { set: [{ id: kategoriId }] },
      };
    }
    // tabel penghubung sendiri (mis. PostCategory) dengan kolom categoryId
    return {
      categories:
        mode === 'create'
          ? { create: [{ categoryId: kategoriId }] }
          : { deleteMany: {}, create: [{ categoryId: kategoriId }] },
    };
  }
  return kolomKategori ? { categoryId: kategoriId } : {};
}

type Temuan = { slug: string; judul: string; masalah: string[] };

/** Cari kategori lewat slug atau nama (nama unik di database); buat bila belum ada. */
async function cariAtauBuatKategori(prisma: PrismaService, nama: string) {
  const slug = slugify(nama);
  const ada = await prisma.category.findFirst({
    where: { OR: [{ slug }, { name: nama }] },
  });
  return ada ?? prisma.category.create({ data: { name: nama, slug } });
}

/** Tanda artikel yang isinya perlu dilihat manual setelah impor. */
function periksaIsi(
  content: string,
  galeri: number,
  adaGambarUtama: boolean,
): string[] {
  const masalah: string[] = [];
  const teks = content
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const adaGambar = /<img\b/i.test(content);
  if (adaTautanPdf(content)) {
    masalah.push(
      'isi berupa tautan PDF yang masih di WordPress: unggah PDF ke CMS lalu ganti tautannya',
    );
  } else if (teks.length < 40 && !adaGambar) {
    masalah.push('isi kosong atau sangat pendek');
  }
  if (/fusion-|avada|wp-block-/i.test(content))
    masalah.push('masih ada sisa markup page builder');
  if (/wp-content\/uploads/i.test(content))
    masalah.push('masih ada gambar yang menunjuk ke WordPress');
  if (!adaGambarUtama && galeri === 0 && !adaGambar)
    masalah.push('tanpa gambar sama sekali');
  return masalah;
}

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

/**
 * WordPress sering menyimpan ukuran piksel lama pada gambar dan caption.
 * Hapus dimensi tetap agar editor dapat membatasi gambar ke lebar kolomnya.
 */
function normalisasiUkuranGambarWp(html: string) {
  return html.replace(/<(img|figure|div)\b[^>]*>/gi, (tag) => {
    const tagGambar = /^<img\b/i.test(tag);
    const tagFigure = /^<figure\b/i.test(tag);
    const wrapperGambarWp =
      /^<div\b/i.test(tag) &&
      /\b(?:class|id)\s*=\s*(["'])[^"']*(?:wp-caption|attachment_|wp-block-image)[^"']*\1/i.test(
        tag,
      );

    if (!tagGambar && !tagFigure && !wrapperGambarWp) return tag;

    let hasil = tag.replace(
      /\s(?:width|height)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,
      '',
    );

    hasil = hasil.replace(
      /\sstyle\s*=\s*(["'])(.*?)\1/i,
      (_atribut: string, kutip: string, style: string) => {
        const styleResponsif = style
          .split(';')
          .filter((aturan) => {
            const properti = aturan.split(':', 1)[0]?.trim().toLowerCase();
            return properti !== 'width' && properti !== 'height';
          })
          .join(';')
          .trim();
        return styleResponsif
          ? ` style=${kutip}${styleResponsif}${kutip}`
          : '';
      },
    );

    return hasil;
  });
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
  let petaPdf: PetaPdf = {};
  try {
    petaPdf = JSON.parse(
      await fs.readFile(path.join(DATA_DIR, 'peta-pdf.json'), 'utf-8'),
    );
  } catch {
    // langkah 3b belum dijalankan: PDF tidak diganti
  }
  const urlAttachmentByWpId = Object.fromEntries(
    sumber
      .filter((item) => item.postType === 'attachment' && item.attachmentUrl)
      .map((item) => [item.wpId, item.attachmentUrl as string]),
  );

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  const prisma = app.get(PrismaService);
  const mediaAda = new Set(
    (await prisma.media.findMany({ select: { id: true } })).map((m) => m.id),
  );

  try {
    const artikel = sumber.filter((item) => item.postType === 'post');
    let dibuatAtauDiperbarui = 0;
    const gagal: { slug: string; galat: string }[] = [];
    const temuan: Temuan[] = [];

    for (const item of artikel) {
      const slug = slugify(item.slug || item.title);
      if (!slug) continue;
      try {
        const kategori = item.categories[0]
          ? await cariAtauBuatKategori(prisma, item.categories[0])
          : null;

        const content = buangSisaPageBuilder(
          cleanHtml(
            ubahParagraf(
              normalisasiUkuranGambarWp(
                gantiUrlGambar(
                  bersihkanShortcode(
                    ubahIframeKeTautan(gantiPdf(item.content, petaPdf)),
                  ),
                  peta,
                ),
              ),
            ),
          ),
        );
        const status = item.status === 'publish' ? 'PUBLISHED' : 'DRAFT';
        const urlGambarUtama = item.thumbnailId
          ? urlAttachmentByWpId[item.thumbnailId]
          : undefined;
        const idUtamaPeta = urlGambarUtama
          ? peta[urlGambarUtama]?.mediaId
          : undefined;
        // Hanya pakai media yang benar-benar ada di database ini.
        const featuredImageId =
          idUtamaPeta && mediaAda.has(idUtamaPeta) ? idUtamaPeta : undefined;
        const gambarHilang = Boolean(item.thumbnailId) && !featuredImageId;

        const post = await prisma.post.upsert({
          where: { slug },
          update: {
            title: item.title,
            excerpt: item.excerpt || null,
            content,
            status,
            ...dataKategori(kategori?.id ?? null, 'update'),
            featuredImageId: featuredImageId ?? null,
            publishedAt:
              status === 'PUBLISHED' ? new Date(item.postDate) : null,
          },
          create: {
            title: item.title,
            slug,
            excerpt: item.excerpt || null,
            content,
            status,
            publishedAt:
              status === 'PUBLISHED' ? new Date(item.postDate) : null,
            authorId: userId,
            ...dataKategori(kategori?.id ?? null, 'create'),
            featuredImageId: featuredImageId ?? null,
          },
        });

        // Galeri: foto tambahan artikel, urutan sesuai unggahan di WordPress.
        const mediaGaleri = (item.galeriIds ?? [])
          .map((wpId) => peta[urlAttachmentByWpId[wpId]]?.mediaId)
          .filter(
            (id): id is string =>
              Boolean(id) &&
              mediaAda.has(id as string) &&
              id !== featuredImageId,
          );
        // Galeri yang diisi manual di CMS dibiarkan bila data tidak memuat foto galeri.
        if (mediaGaleri.length > 0) {
          await prisma.postMedia.deleteMany({ where: { postId: post.id } });
          await prisma.postMedia.createMany({
            data: [...new Set(mediaGaleri)].map((mediaId, order) => ({
              postId: post.id,
              mediaId,
              order,
            })),
          });
        }

        dibuatAtauDiperbarui += 1;

        // PDF yang belum punya aset (langkah 3b gagal atau belum dijalankan) dicatat.
        const pdfBelum = daftarPdf(item.content).filter((url) => !petaPdf[url]);
        const masalah = periksaIsi(
          content,
          mediaGaleri.length,
          Boolean(featuredImageId),
        );
        pdfBelum.forEach((url) =>
          masalah.push(
            `PDF belum diunggah (jalankan langkah 3b atau unggah manual): ${url}`,
          ),
        );
        if (gambarHilang) {
          masalah.push(
            'gambar utama belum ada di database: jalankan ulang langkah 2 dan 3, lalu langkah 4',
          );
        }
        if (masalah.length) temuan.push({ slug, judul: item.title, masalah });
        if (dibuatAtauDiperbarui % 50 === 0) {
          console.log(`  ${dibuatAtauDiperbarui}/${artikel.length} artikel`);
        }
      } catch (error) {
        gagal.push({
          slug,
          galat: error instanceof Error ? error.message : String(error),
        });
        console.warn(
          `GAGAL ${slug}: ${gagal[gagal.length - 1].galat.split('\n').pop()}`,
        );
      }
    }

    await fs.writeFile(
      path.join(DATA_DIR, 'laporan-kualitas.json'),
      JSON.stringify({ gagal, temuan }, null, 2),
    );
    console.log(`Artikel dibuat/diperbarui: ${dibuatAtauDiperbarui}`);
    console.log(
      `Gagal: ${gagal.length}. Perlu dilihat manual: ${temuan.length}.`,
    );
    console.log(`Rincian: ${path.join(DATA_DIR, 'laporan-kualitas.json')}`);
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error('Gagal mengimpor konten:', error);
  process.exitCode = 1;
});

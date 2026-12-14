import { PrismaClient, Role, PostStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const isProduction = process.env.NODE_ENV === 'production';
const DEV_PASSWORD = 'admin123';

/**
 * Kata sandi akun awal. Di produksi wajib diisi lewat environment (SEED_ADMIN_PASSWORD,
 * SEED_EDITOR_PASSWORD, minimal 12 karakter); kata sandi bawaan hanya untuk lokal.
 */
function seedPassword(name: 'SEED_ADMIN_PASSWORD' | 'SEED_EDITOR_PASSWORD') {
  const value = process.env[name];
  if (!isProduction) return value || DEV_PASSWORD;
  if (!value || value.length < 12 || value === DEV_PASSWORD) {
    throw new Error(`${name} wajib diisi (minimal 12 karakter) saat NODE_ENV=production`);
  }
  return value;
}

async function main() {
  const adminPassword = await bcrypt.hash(seedPassword('SEED_ADMIN_PASSWORD'), 12);
  const editorPassword = await bcrypt.hash(seedPassword('SEED_EDITOR_PASSWORD'), 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@gunungrizki.co.id' },
    update: {},
    create: {
      name: 'Administrator',
      username: 'admin',
      email: 'admin@gunungrizki.co.id',
      password: adminPassword,
      role: Role.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { email: 'editor@gunungrizki.co.id' },
    update: {},
    create: {
      name: 'Editor Konten',
      username: 'editor',
      email: 'editor@gunungrizki.co.id',
      password: editorPassword,
      role: Role.EDITOR,
    },
  });

  const kategori = [
    { name: 'Event & Kegiatan', slug: 'event-kegiatan', order: 0 },
    { name: 'Tips Finansial', slug: 'tips-finansial', order: 1 },
    { name: 'Pengumuman', slug: 'pengumuman', order: 2 },
  ];

  for (const k of kategori) {
    await prisma.category.upsert({
      where: { slug: k.slug },
      update: {},
      create: k,
    });
  }

  // Artikel contoh hanya untuk lokal; jangan tampil di situs produksi.
  const articles = isProduction ? [] : [
    {
      title: 'Banking Day BPR Gunung Rizki bersama PAUD/TK Nurul Quran',
      slug: 'banking-day-bersama-paud-tk-nurul-quran',
      excerpt: 'Kegiatan edukasi menabung sejak dini bersama siswa PAUD/TK.',
      content: '<p>BPR Gunung Rizki mengadakan kegiatan Banking Day.</p>',
      status: PostStatus.PUBLISHED,
      publishedAt: new Date(),
    },
    {
      title: 'Tips Mengatur Keuangan untuk Karyawan Muda',
      slug: 'tips-mengatur-keuangan-karyawan-muda',
      excerpt: 'Panduan sederhana mengelola gaji bulanan.',
      content: '<p>Mulailah dengan mencatat pengeluaran harian.</p>',
      status: PostStatus.PUBLISHED,
      publishedAt: new Date(),
    },
    {
      title: 'Artikel Contoh yang Masih Draft',
      slug: 'artikel-contoh-draft',
      excerpt: 'Artikel ini belum dipublikasikan.',
      content: '<p>Isi sementara.</p>',
      status: PostStatus.DRAFT,
    },
  ];

  for (const article of articles) {
    await prisma.post.upsert({
      where: { slug: article.slug },
      update: {},
      create: { ...article, authorId: admin.id },
    });
  }

  console.log('Seed selesai.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

  

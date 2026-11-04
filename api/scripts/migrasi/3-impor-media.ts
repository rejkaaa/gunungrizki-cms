import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../src/app.module';
import { MediaService } from '../../src/modules/media/media.service';
import * as fs from 'fs/promises';
import * as path from 'path';
import type { PetaMedia } from './types';

const DATA_DIR = path.join(process.cwd(), 'scripts', 'migrasi', 'data');
const DOWNLOAD_DIR = path.join(DATA_DIR, 'unduhan');

async function main() {
  const userId = process.env.MIGRASI_USER_ID;
  if (!userId) {
    throw new Error('MIGRASI_USER_ID wajib diisi dengan ID user Admin');
  }

  const unduhan = JSON.parse(
    await fs.readFile(path.join(DATA_DIR, 'media-unduhan.json'), 'utf-8'),
  ) as Record<string, { file: string; status: 'ok' | 'gagal' }>;

  let peta: Record<string, PetaMedia> = {};
  try {
    peta = JSON.parse(
      await fs.readFile(path.join(DATA_DIR, 'peta-media.json'), 'utf-8'),
    );
  } catch {
    // Jalankan pertama kali tanpa pemetaan sebelumnya.
  }

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  const mediaService = app.get(MediaService);

  try {
    for (const [urlLama, info] of Object.entries(unduhan)) {
      if (info.status !== 'ok' || peta[urlLama]) continue;

      const filePath = path.join(DOWNLOAD_DIR, info.file);
      const buffer = await fs.readFile(filePath);
      const file = {
        fieldname: 'file',
        originalname: info.file,
        encoding: '7bit',
        mimetype: 'application/octet-stream',
        destination: DOWNLOAD_DIR,
        filename: info.file,
        path: filePath,
        size: buffer.length,
        buffer,
      } as Express.Multer.File;

      const media = await mediaService.upload(file, userId);
      peta[urlLama] = {
        mediaId: media.id,
        urlLama,
        urlBaru: `/uploads/${media.storedName}-medium.webp`,
      };
      console.log(`Diimpor: ${urlLama}`);

      await fs.writeFile(
        path.join(DATA_DIR, 'peta-media.json'),
        JSON.stringify(peta, null, 2),
      );
    }
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error('Gagal mengimpor media:', error);
  process.exitCode = 1;
});

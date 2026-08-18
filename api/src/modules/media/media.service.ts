import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import sharp from 'sharp';
import * as fs from 'fs/promises';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { ALLOWED_FORMATS, FULL_WIDTH, IMAGE_SIZES } from './media.constants';

@Injectable()
export class MediaService {
  private readonly uploadDir = path.join(process.cwd(), 'uploads');
  private readonly originalDir = path.join(this.uploadDir, 'originals');

  constructor(private prisma: PrismaService) {}

  async upload(file: Express.Multer.File, userId: string, alt?: string) {
    if (!file) {
      throw new BadRequestException('Tidak ada berkas yang diunggah');
    }

    await fs.mkdir(this.uploadDir, { recursive: true });
    await fs.mkdir(this.originalDir, { recursive: true });

    // 1. Validasi berdasarkan isi berkas, bukan nama atau header
    let image: sharp.Sharp;
    let meta: sharp.Metadata;

    try {
      image = sharp(file.buffer, { failOn: 'error' }).rotate();
      meta = await image.metadata();
      console.log('Format terdeteksi:', meta.format);
    } catch {
      throw new BadRequestException('Berkas bukan gambar yang valid');
    }

    if (!meta.format || !ALLOWED_FORMATS.includes(meta.format)) {
      throw new BadRequestException('Format harus JPG, PNG, atau WebP');
    }

    const storedName = randomUUID();

    // 2. Simpan berkas asli untuk keperluan unduh ulang
    const originalExt = meta.format === 'jpeg' ? 'jpg' : meta.format;
    await fs.writeFile(
      path.join(this.originalDir, `${storedName}.${originalExt}`),
      file.buffer,
    );

    // 3. Versi penuh dalam WebP
    const full = await image
      .clone()
      .resize({ width: FULL_WIDTH, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

    await fs.writeFile(path.join(this.uploadDir, `${storedName}.webp`), full);

    // 4. Turunan ukuran kecil
    await Promise.all(
      Object.entries(IMAGE_SIZES).map(async ([label, width]) => {
        const resized = await image
          .clone()
          .resize({ width, withoutEnlargement: true })
          .webp({ quality: 78 })
          .toBuffer();

        await fs.writeFile(
          path.join(this.uploadDir, `${storedName}-${label}.webp`),
          resized,
        );
      }),
    );

    const fullMeta = await sharp(full).metadata();

    return this.prisma.media.create({
      data: {
        filename: file.originalname,
        storedName,
        mimeType: 'image/webp',
        size: full.length,
        width: fullMeta.width,
        height: fullMeta.height,
        alt: alt ?? null,
        uploadedById: userId,
      },
    });
  }

  async findAll(page = 1, limit = 24, search?: string) {
    const skip = (page - 1) * limit;

    const where = search
      ? { filename: { contains: search, mode: 'insensitive' as const } }
      : {};

    const [data, total] = await Promise.all([
      this.prisma.media.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.media.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const media = await this.prisma.media.findUnique({ where: { id } });

    if (!media) {
      throw new NotFoundException('Media tidak ditemukan');
    }

    return media;
  }

  async updateAlt(id: string, alt: string) {
    await this.findOne(id);

    return this.prisma.media.update({
      where: { id },
      data: { alt },
    });
  }

  async remove(id: string) {
    const media = await this.findOne(id);

    // Hapus baris database dulu, baru berkasnya
    await this.prisma.media.delete({ where: { id } });

    const targets = [
      path.join(this.uploadDir, `${media.storedName}.webp`),
      ...Object.keys(IMAGE_SIZES).map((label) =>
        path.join(this.uploadDir, `${media.storedName}-${label}.webp`),
      ),
    ];

    await Promise.all(
      targets.map((file) => fs.unlink(file).catch(() => undefined)),
    );

    // Berkas asli bisa punya ekstensi apa saja
    for (const ext of ['jpg', 'png', 'webp']) {
      await fs
        .unlink(path.join(this.originalDir, `${media.storedName}.${ext}`))
        .catch(() => undefined);
    }

    return { message: 'Media berhasil dihapus' };
  }
}

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import * as fs from 'fs/promises';
import * as path from 'path';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { MAX_PAGE_PDF_SIZE, PAGE_PDF_MAGIC } from './page-assets.constants';

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type PagePdfAssetRecord = {
  id: string;
  filename: string;
  storedName: string;
  mimeType: string;
  size: number;
  createdAt: Date;
};

type PagePdfAssetSummary = Omit<PagePdfAssetRecord, 'storedName'>;

@Injectable()
export class PageAssetsService {
  private readonly directory = path.join(
    process.cwd(),
    'storage',
    'page-assets',
  );

  constructor(private readonly prisma: PrismaService) {}

  findPdfs() {
    return this.prisma.$queryRaw<PagePdfAssetSummary[]>(Prisma.sql`
      SELECT "id", "filename", "mimeType", "size", "createdAt"
      FROM "page_assets"
      ORDER BY "createdAt" DESC
    `);
  }

  async uploadPdf(file: Express.Multer.File, userId: string) {
    if (!file?.buffer?.length) {
      throw new BadRequestException('Berkas PDF wajib diunggah');
    }
    if (file.size > MAX_PAGE_PDF_SIZE) {
      throw new BadRequestException('Ukuran PDF maksimal 25 MB');
    }
    if (!file.originalname.toLowerCase().endsWith('.pdf')) {
      throw new BadRequestException('Nama berkas harus menggunakan ekstensi PDF');
    }
    if (!file.buffer.subarray(0, PAGE_PDF_MAGIC.length).equals(PAGE_PDF_MAGIC)) {
      throw new BadRequestException('Berkas harus berformat PDF');
    }

    await fs.mkdir(this.directory, { recursive: true });
    const storedName = randomUUID();
    const filePath = path.join(this.directory, storedName + '.pdf');
    const filename =
      path
        .basename(file.originalname.replace(/\\/g, '/'))
        .slice(0, 255) || 'Dokumen.pdf';
    await fs.writeFile(filePath, file.buffer, { flag: 'wx' });

    try {
      const rows = await this.prisma.$queryRaw<PagePdfAssetRecord[]>(Prisma.sql`
        INSERT INTO "page_assets"
          ("id", "filename", "storedName", "mimeType", "size", "uploadedById")
        VALUES
          (${randomUUID()}, ${filename}, ${storedName}, 'application/pdf', ${file.size}, ${userId})
        RETURNING "id", "filename", "storedName", "mimeType", "size", "createdAt"
      `);
      const { storedName: _storedName, ...asset } = rows[0];
      return asset;
    } catch (error) {
      await fs.unlink(filePath).catch(() => undefined);
      throw error;
    }
  }

  async getPdf(id: string) {
    if (!UUID_PATTERN.test(id)) {
      throw new NotFoundException('Berkas PDF tidak ditemukan');
    }

    const rows = await this.prisma.$queryRaw<PagePdfAssetRecord[]>(Prisma.sql`
      SELECT "id", "filename", "storedName", "mimeType", "size", "createdAt"
      FROM "page_assets"
      WHERE "id" = ${id}
      LIMIT 1
    `);
    const asset = rows[0];
    if (!asset) {
      throw new NotFoundException('Berkas PDF tidak ditemukan');
    }

    if (!UUID_PATTERN.test(asset.storedName)) {
      throw new NotFoundException('Berkas PDF tidak ditemukan');
    }
    const filePath = path.join(this.directory, asset.storedName + '.pdf');
    try {
      await fs.access(filePath);
    } catch {
      throw new NotFoundException('Berkas PDF tidak ditemukan');
    }

    return { asset, filePath };
  }
}

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as fs from 'fs/promises';
import * as path from 'path';
import { randomUUID } from 'crypto';
import { PostStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateDocumentDto } from './dto/create-document.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { PDF_MAGIC } from './documents.constants';
import { AuditAction } from '@prisma/client';

@Injectable()
export class DocumentsService {
  private readonly dir = path.join(process.cwd(), 'storage', 'documents');

  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  async create(
    file: Express.Multer.File,
    dto: CreateDocumentDto,
    userId: string,
  ) {
    if (!file) {
      throw new BadRequestException('Berkas PDF wajib diunggah');
    }

    // Periksa isi berkas, bukan ekstensinya
    if (!file.buffer.subarray(0, 5).equals(PDF_MAGIC)) {
      throw new BadRequestException('Berkas harus berformat PDF');
    }

    await fs.mkdir(this.dir, { recursive: true });

    const storedName = randomUUID();
    await fs.writeFile(path.join(this.dir, `${storedName}.pdf`), file.buffer);

    const doc = await this.prisma.document.create({
      data: {
        title: dto.title,
        category: dto.category,
        year: dto.year,
        filename: file.originalname,
        storedName,
        size: file.size,
        status: dto.status ?? PostStatus.DRAFT,
        uploadedById: userId,
      },
    });

    await this.audit.catat({
      action: AuditAction.CREATE,
      entity: 'Document',
      entityId: doc.id,
      summary:
        doc.status === PostStatus.PUBLISHED
          ? `Mengunggah dan menerbitkan dokumen: ${doc.title} (${doc.year})`
          : `Mengunggah dokumen: ${doc.title} (${doc.year})`,
      userId,
    });

    return doc;
  }

  async findAll() {
    return this.prisma.document.findMany({
      orderBy: [{ year: 'desc' }, { category: 'asc' }],
      where: { deletedAt: null },
    });
  }

  /** Dikelompokkan per tahun, terbaru dulu. */
  async findPublishedByYear() {
    const semua = await this.prisma.document.findMany({
      where: { status: PostStatus.PUBLISHED, deletedAt: null },
      orderBy: [{ year: 'desc' }, { category: 'asc' }, { title: 'asc' }],
    });

    const tahun = [...new Set(semua.map((d) => d.year))];

    return tahun.map((year) => ({
      year,
      documents: semua.filter((d) => d.year === year),
    }));
  }

  async findOne(id: string) {
    const doc = await this.prisma.document.findUnique({ where: { id } });

    if (!doc || doc.deletedAt) {
      throw new NotFoundException('Dokumen tidak ditemukan');
    }

    return doc;
  }

  /** Dipakai controller untuk mengirim berkasnya. */
  async getFilePath(id: string) {
    const doc = await this.findOne(id);

    if (doc.status !== PostStatus.PUBLISHED) {
      throw new NotFoundException('Dokumen tidak ditemukan');
    }

    return {
      path: path.join(this.dir, `${doc.storedName}.pdf`),
      filename: doc.filename,
    };
  }

  async update(id: string, dto: UpdateDocumentDto, userId: string) {
    const doc = await this.findOne(id);

    const data: Prisma.DocumentUpdateInput = {};

    if (dto.title) data.title = dto.title;
    if (dto.category) data.category = dto.category;
    if (dto.year) data.year = dto.year;
    if (dto.status) data.status = dto.status;

    const hasil = await this.prisma.document.update({ where: { id }, data });

    const baruTerbit =
      dto.status === PostStatus.PUBLISHED && doc.status === PostStatus.DRAFT;

    const ditarik =
      dto.status === PostStatus.DRAFT && doc.status === PostStatus.PUBLISHED;

    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: 'Document',
      entityId: id,
      summary: baruTerbit
        ? `Menerbitkan dokumen: ${hasil.title} (${hasil.year})`
        : ditarik
          ? `Menarik dokumen dari publikasi: ${hasil.title} (${hasil.year})`
          : `Mengubah dokumen: ${hasil.title} (${hasil.year})`,
      userId,
    });

    return hasil;
  }

  async remove(id: string, userId: string) {
    const doc = await this.findOne(id);

    await this.prisma.document.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById: userId },
    });

    await this.audit.catat({
      action: AuditAction.DELETE,
      entity: 'Document',
      entityId: id,
      summary: `Memindahkan dokumen ke tempat sampah: ${doc.title} (${doc.year})`,
      userId,
    });

    return { message: 'Dokumen dipindahkan ke tempat sampah' };
  }

  async findTrash() {
    return this.prisma.document.findMany({
      where: { deletedAt: { not: null } },
      orderBy: { deletedAt: 'desc' },
    });
  }

  async restore(id: string, userId: string) {
    const doc = await this.prisma.document.findUnique({ where: { id } });

    if (!doc || !doc.deletedAt) {
      throw new NotFoundException('Dokumen tidak ada di tempat sampah');
    }

    await this.prisma.document.update({
      where: { id },
      data: { deletedAt: null, deletedById: null },
    });

    await this.audit.catat({
      action: AuditAction.RESTORE,
      entity: 'Document',
      entityId: id,
      summary: `Memulihkan dokumen: ${doc.title} (${doc.year})`,
      userId,
    });

    return { message: 'Dokumen dipulihkan' };
  }

  async hapusPermanen(id: string, userId: string) {
    const doc = await this.prisma.document.findUnique({ where: { id } });

    if (!doc || !doc.deletedAt) {
      throw new NotFoundException('Dokumen tidak ada di tempat sampah');
    }

    await this.prisma.document.delete({ where: { id } });

    await fs
      .unlink(path.join(this.dir, `${doc.storedName}.pdf`))
      .catch(() => undefined);

    await this.audit.catat({
      action: AuditAction.DELETE,
      entity: 'Document',
      entityId: id,
      summary: `Menghapus permanen dokumen: ${doc.title} (${doc.year})`,
      userId,
    });

    return { message: 'Dokumen dihapus permanen' };
  }
}

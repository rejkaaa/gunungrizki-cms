import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as fs from 'fs/promises';
import * as path from 'path';
import { createHash, randomUUID } from 'crypto';
import { PostStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateDocumentDto } from './dto/create-document.dto';
import { UpdateDocumentDto } from './dto/update-document.dto';
import { PublishedDocumentsQueryDto } from './dto/published-documents-query.dto';
import { PDF_MAGIC } from './documents.constants';
import { AuditAction } from '@prisma/client';

const PUBLIC_DOCUMENT_SELECT = {
  id: true,
  title: true,
  year: true,
  size: true,
  category: {
    select: { id: true, name: true, slug: true, order: true },
  },
} satisfies Prisma.DocumentSelect;

const PUBLIC_DOCUMENT_ORDER: Prisma.DocumentOrderByWithRelationInput[] = [
  { year: 'desc' },
  { category: { order: 'asc' } },
  { title: 'asc' },
  { id: 'asc' },
];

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

    const category = await this.prisma.documentCategory.findUnique({
      where: { id: dto.categoryId },
      select: { id: true },
    });
    if (!category) {
      throw new NotFoundException('Kategori laporan tidak ditemukan');
    }

    await fs.mkdir(this.dir, { recursive: true });

    const storedName = randomUUID();
    await fs.writeFile(path.join(this.dir, `${storedName}.pdf`), file.buffer);
    const status = dto.status ?? PostStatus.DRAFT;

    const doc = await this.prisma.document.create({
      data: {
        title: dto.title,
        categoryId: dto.categoryId,
        year: dto.year,
        filename: file.originalname,
        storedName,
        size: file.size,
        status,
        publishedAt:
          status === PostStatus.PUBLISHED ? new Date() : null,
        uploadedById: userId,
      },
      include: { category: true },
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
      orderBy: [
        { year: 'desc' },
        { category: { order: 'asc' } },
        { title: 'asc' },
      ],
      where: { deletedAt: null },
      include: { category: true },
    });
  }

  /** Dikelompokkan per tahun, terbaru dulu. */
  async findPublishedByYear() {
    const semua = await this.prisma.document.findMany({
      where: { status: PostStatus.PUBLISHED, deletedAt: null },
      orderBy: [
        { year: 'desc' },
        { category: { order: 'asc' } },
        { title: 'asc' },
      ],
      include: {
        category: {
          select: { id: true, name: true, slug: true, order: true },
        },
      },
    });

    const tahun = [...new Set(semua.map((d) => d.year))];

    return tahun.map((year) => ({
      year,
      documents: semua
        .filter((d) => d.year === year)
        .map(({ publishedAt: _publishedAt, ...document }) => document),
    }));
  }

  /** Ringkasan publik dan 12 dokumen awal untuk empat tahun terbaru yang tersedia. */
  async getPublishedArchive() {
    const where: Prisma.DocumentWhereInput = {
      status: PostStatus.PUBLISHED,
      deletedAt: null,
    };

    const [yearCounts, categories, latest] = await Promise.all([
      this.prisma.document.groupBy({
        by: ['year'],
        where,
        _count: { _all: true },
        orderBy: { year: 'desc' },
      }),
      this.prisma.documentCategory.findMany({
        where: { documents: { some: where } },
        select: { id: true, name: true, slug: true, order: true },
        orderBy: [{ order: 'asc' }, { name: 'asc' }],
      }),
      this.prisma.document.findFirst({
        where,
        select: PUBLIC_DOCUMENT_SELECT,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
    ]);

    const years = yearCounts.map(({ year, _count }) => ({
      year,
      count: _count._all,
    }));
    const visibleYears = years.slice(0, 4);
    const limit = 12;
    const groups = await Promise.all(
      visibleYears.map(async ({ year, count }) => ({
        year,
        total: count,
        page: 1,
        limit,
        totalPages: Math.ceil(count / limit),
        documents: await this.prisma.document.findMany({
          where: { ...where, year },
          select: PUBLIC_DOCUMENT_SELECT,
          orderBy: PUBLIC_DOCUMENT_ORDER,
          take: limit,
        }),
      })),
    );

    return { years, categories, recent: latest, groups };
  }

  /** Halaman dokumen publik untuk rak tahun, pencarian, dan filter kategori. */
  async findPublishedPage(query: PublishedDocumentsQueryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const where: Prisma.DocumentWhereInput = {
      status: PostStatus.PUBLISHED,
      deletedAt: null,
    };
    const search = query.q?.trim();

    if (query.year !== undefined) where.year = query.year;
    if (query.categoryId) where.categoryId = query.categoryId;
    if (search) where.title = { contains: search, mode: 'insensitive' };

    const total = await this.prisma.document.count({ where });
    const totalPages = Math.ceil(total / limit);
    const data = (page - 1) * limit >= total
      ? []
      : await this.prisma.document.findMany({
          where,
          select: PUBLIC_DOCUMENT_SELECT,
          orderBy: PUBLIC_DOCUMENT_ORDER,
          skip: (page - 1) * limit,
          take: limit,
        });

    return { data, meta: { page, limit, total, totalPages } };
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

  async catatUnduhan(
    documentId: string,
    ip?: string,
    userAgent?: string,
  ) {
    const ipHash = ip
      ? createHash('sha256')
          .update(ip + (process.env.IP_SALT ?? 'gunungrizki'))
          .digest('hex')
          .slice(0, 32)
      : null;

    await this.prisma
      .$transaction([
        this.prisma.documentDownload.create({
          data: {
            documentId,
            ipHash,
            userAgent: userAgent?.slice(0, 200),
          },
        }),
        this.prisma.document.update({
          where: { id: documentId },
          data: { downloadCount: { increment: 1 } },
        }),
      ])
      .catch(() => undefined);
  }

  async statistikUnduhan(id: string) {
    await this.findOne(id);

    const rows = await this.prisma.$queryRaw<
      { month: Date; count: number }[]
    >(Prisma.sql`
      SELECT date_trunc('month', "createdAt") AS month,
             COUNT(*)::int AS count
      FROM "document_downloads"
      WHERE "documentId" = ${id}
      GROUP BY 1
      ORDER BY 1 ASC
    `);

    return rows.map((row) => ({
      month: row.month.toISOString().slice(0, 7),
      count: Number(row.count),
    }));
  }

  async update(id: string, dto: UpdateDocumentDto, userId: string) {
    const doc = await this.findOne(id);

    const data: Prisma.DocumentUpdateInput = {};

    if (dto.title) data.title = dto.title;
    if (dto.categoryId !== undefined) {
      const category = await this.prisma.documentCategory.findUnique({
        where: { id: dto.categoryId },
        select: { id: true },
      });
      if (!category) {
        throw new NotFoundException('Kategori laporan tidak ditemukan');
      }
      data.category = { connect: { id: dto.categoryId } };
    }
    if (dto.year) data.year = dto.year;
    if (dto.status) data.status = dto.status;

    const baruTerbit =
      dto.status === PostStatus.PUBLISHED && doc.status === PostStatus.DRAFT;

    const ditarik =
      dto.status === PostStatus.DRAFT && doc.status === PostStatus.PUBLISHED;

    if (baruTerbit) data.publishedAt = new Date();

    const hasil = await this.prisma.document.update({
      where: { id },
      data,
      include: { category: true },
    });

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
      include: { category: true },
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

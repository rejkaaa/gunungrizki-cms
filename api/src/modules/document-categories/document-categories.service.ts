import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditAction } from '@prisma/client';
import { slugify } from '../../common/utils/slug.util';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { CreateDocumentCategoryDto } from './dto/create-document-category.dto';
import { UpdateDocumentCategoryDto } from './dto/update-document-category.dto';

@Injectable()
export class DocumentCategoriesService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  findAllForAdmin() {
    return this.prisma.documentCategory.findMany({
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { documents: true } } },
    });
  }

  private async slugTersedia(name: string, ignoreId?: string) {
    const slug = slugify(name);
    if (!slug) {
      throw new BadRequestException('Nama kategori tidak bisa dijadikan URL');
    }

    const existing = await this.prisma.documentCategory.findFirst({
      where: { slug, id: ignoreId ? { not: ignoreId } : undefined },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('Kategori dengan URL tersebut sudah ada');
    }
    return slug;
  }

  private async pastikanNamaTersedia(name: string, ignoreId?: string) {
    const existing = await this.prisma.documentCategory.findFirst({
      where: {
        name: { equals: name, mode: 'insensitive' },
        id: ignoreId ? { not: ignoreId } : undefined,
      },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('Kategori dengan nama tersebut sudah ada');
    }
  }

  async create(dto: CreateDocumentCategoryDto, userId: string) {
    const name = dto.name.trim();
    await this.pastikanNamaTersedia(name);
    const slug = await this.slugTersedia(name);
    const last = await this.prisma.documentCategory.aggregate({
      _max: { order: true },
    });

    const category = await this.prisma.documentCategory.create({
      data: {
        name,
        slug,
        description: dto.description?.trim() || null,
        order: (last._max.order ?? -1) + 1,
      },
      include: { _count: { select: { documents: true } } },
    });

    await this.audit.catat({
      action: AuditAction.CREATE,
      entity: 'DocumentCategory',
      entityId: category.id,
      summary: `Membuat kategori laporan: ${category.name}`,
      userId,
    });
    return category;
  }

  async update(id: string, dto: UpdateDocumentCategoryDto, userId: string) {
    const category = await this.prisma.documentCategory.findUnique({
      where: { id },
    });
    if (!category) {
      throw new NotFoundException('Kategori laporan tidak ditemukan');
    }

    const data: {
      name?: string;
      slug?: string;
      description?: string | null;
    } = {};

    if (dto.name !== undefined && dto.name.trim() !== category.name) {
      const name = dto.name.trim();
      await this.pastikanNamaTersedia(name, id);
      data.name = name;
      data.slug = await this.slugTersedia(name, id);
    }
    if (dto.description !== undefined) {
      data.description = dto.description.trim() || null;
    }

    const updated = await this.prisma.documentCategory.update({
      where: { id },
      data,
      include: { _count: { select: { documents: true } } },
    });

    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: 'DocumentCategory',
      entityId: id,
      summary: `Mengubah kategori laporan: ${updated.name}`,
      userId,
    });
    return updated;
  }

  async reorder(ids: string[], userId: string) {
    const categories = await this.prisma.documentCategory.findMany({
      select: { id: true },
    });
    const currentIds = new Set(categories.map((category) => category.id));
    if (
      ids.length !== categories.length ||
      new Set(ids).size !== ids.length ||
      ids.some((id) => !currentIds.has(id))
    ) {
      throw new BadRequestException(
        'Urutan kategori harus berisi semua kategori tepat satu kali',
      );
    }

    await this.prisma.$transaction(
      ids.map((id, order) =>
        this.prisma.documentCategory.update({
          where: { id },
          data: { order },
        }),
      ),
    );
    const updated = await this.findAllForAdmin();

    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: 'DocumentCategory',
      summary: 'Mengubah urutan kategori laporan',
      userId,
    });
    return updated;
  }

  async remove(id: string, userId: string) {
    const [category, categoryCount] = await Promise.all([
      this.prisma.documentCategory.findUnique({
        where: { id },
        include: { _count: { select: { documents: true } } },
      }),
      this.prisma.documentCategory.count(),
    ]);
    if (!category) {
      throw new NotFoundException('Kategori laporan tidak ditemukan');
    }
    if (categoryCount <= 1) {
      throw new ConflictException('Kategori laporan terakhir tidak dapat dihapus');
    }
    if (category._count.documents > 0) {
      throw new ConflictException(
        `Pindahkan atau hapus permanen ${category._count.documents} dokumen terkait sebelum menghapus kategori ini.`,
      );
    }

    await this.prisma.documentCategory.delete({ where: { id } });
    const remaining = await this.prisma.documentCategory.findMany({
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      select: { id: true },
    });
    await this.prisma.$transaction(
      remaining.map(({ id: categoryId }, order) =>
        this.prisma.documentCategory.update({
          where: { id: categoryId },
          data: { order },
        }),
      ),
    );

    await this.audit.catat({
      action: AuditAction.DELETE,
      entity: 'DocumentCategory',
      entityId: id,
      summary: `Menghapus kategori laporan: ${category.name}`,
      userId,
    });
    return { message: `Kategori "${category.name}" berhasil dihapus` };
  }
}

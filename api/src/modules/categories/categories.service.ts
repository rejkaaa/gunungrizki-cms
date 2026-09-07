import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { slugify } from '../../common/utils/slug.util';
import { AuditAction, PostStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class CategoriesService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  async create(dto: CreateCategoryDto, userId: string) {
    const slug = slugify(dto.name);

    if (!slug) {
      throw new BadRequestException('Nama tidak bisa dijadikan slug');
    }

    const existing = await this.prisma.category.findFirst({
      where: { OR: [{ name: dto.name }, { slug }] },
    });

    if (existing) {
      throw new ConflictException('Kategori dengan nama itu sudah ada');
    }

    const category = await this.prisma.category.create({
      data: {
        name: dto.name,
        slug,
        description: dto.description,
        order: dto.order ?? 0,
      },
    });
    await this.audit.catat({
      action: AuditAction.CREATE,
      entity: 'Category',
      entityId: category.id,
      summary: `Membuat kategori: ${category.name}`,
      userId,
    });

    return category;
  }

  async findAll() {
    return this.prisma.category.findMany({
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      include: {
        _count: {
          select: {
            posts: { where: { deletedAt: null } },
          },
        },
      },
    });
  }

    async findBySlug(slug: string) {
    const category = await this.prisma.category.findUnique({
      where: { slug },
      include: {
        _count: {
          select: {
            posts: {
              where: {
                status: PostStatus.PUBLISHED,
                deletedAt: null,
              },
            },
          },
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Kategori tidak ditemukan');
    }

    return category;
  }

  async update(id: string, dto: UpdateCategoryDto, userId: string) {
    const category = await this.prisma.category.findUnique({ where: { id } });

    if (!category) {
      throw new NotFoundException('Kategori tidak ditemukan');
    }

    const data: any = {};

    if (dto.name && dto.name !== category.name) {
      data.name = dto.name;
      data.slug = slugify(dto.name);

      const bentrok = await this.prisma.category.findFirst({
        where: {
          OR: [{ name: data.name }, { slug: data.slug }],
          id: { not: id },
        },
      });

      if (bentrok) {
        throw new ConflictException('Kategori dengan nama itu sudah ada');
      }
    }

    if (dto.description !== undefined) data.description = dto.description;
    if (dto.order !== undefined) data.order = dto.order;

    const hasil = await this.prisma.category.update({ where: { id }, data });

    const gantiNama = dto.name && dto.name !== category.name;

    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: 'Category',
      entityId: id,
      summary: gantiNama
        ? `Mengubah nama kategori "${category.name}" menjadi "${hasil.name}" (alamat berubah dari /${category.slug} ke /${hasil.slug})`
        : `Mengubah kategori: ${hasil.name}`,
      userId,
    });

    return hasil;
  }

  async remove(id: string, userId: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { posts: true } } },
    });

    if (!category) {
      throw new NotFoundException('Kategori tidak ditemukan');
    }

    await this.prisma.category.delete({ where: { id } });

    await this.audit.catat({
      action: AuditAction.DELETE,
      entity: 'Category',
      entityId: id,
      summary:
        category._count.posts > 0
          ? `Menghapus kategori "${category.name}" — ${category._count.posts} artikel kehilangan kategorinya`
          : `Menghapus kategori: ${category.name}`,
      userId,
    });

    return {
      message:
        category._count.posts > 0
          ? `Kategori dihapus. ${category._count.posts} artikel kini tanpa kategori.`
          : 'Kategori berhasil dihapus',
    };
  }

  
}

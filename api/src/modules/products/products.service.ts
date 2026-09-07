import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditAction, PostStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { slugify } from '../../common/utils/slug.util';
import { cleanHtml } from '../../common/utils/sanitize.util';

const LABEL_TIPE: Record<string, string> = {
  TABUNGAN: 'Tabungan',
  DEPOSITO: 'Deposito',
  KREDIT: 'Kredit',
};

@Injectable()
export class ProductsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  private async generateUniqueSlug(name: string, ignoreId?: string) {
    const base = slugify(name);

    if (!base) {
      throw new BadRequestException('Nama tidak bisa dijadikan slug');
    }

    let slug = base;
    let counter = 1;

    while (true) {
      const existing = await this.prisma.product.findUnique({
        where: { slug },
      });

      if (!existing || existing.id === ignoreId) break;

      counter += 1;
      slug = `${base}-${counter}`;
    }

    return slug;
  }

  async create(dto: CreateProductDto, userId: string) {
    const slug = await this.generateUniqueSlug(dto.slug || dto.name);

    const product = await this.prisma.product.create({
      data: {
        type: dto.type,
        name: dto.name,
        slug,
        summary: dto.summary,
        content: cleanHtml(dto.content),
        status: dto.status ?? PostStatus.DRAFT,
        order: dto.order ?? 0,
        featuredImageId: dto.featuredImageId ?? null,
      },
      include: { featuredImage: true },
    });
    await this.audit.catat({
      action: AuditAction.CREATE,
      entity: 'Product',
      entityId: product.id,
      summary:
        product.status === PostStatus.PUBLISHED
          ? `Membuat dan menerbitkan produk ${LABEL_TIPE[product.type]}: ${product.name}`
          : `Membuat draf produk ${LABEL_TIPE[product.type]}: ${product.name}`,
      userId,
    });

    return product;
  }

  async findAll() {
    return this.prisma.product.findMany({
      where: { deletedAt: null },
      orderBy: [{ type: 'asc' }, { order: 'asc' }],
      include: { featuredImage: true },
    });
  }

  /** Dikelompokkan per jenis, untuk situs publik. */
  async findPublishedGrouped() {
    const semua = await this.prisma.product.findMany({
      where: { status: PostStatus.PUBLISHED, deletedAt: null },
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      include: { featuredImage: true },
    });

    return {
      TABUNGAN: semua.filter((p) => p.type === 'TABUNGAN'),
      DEPOSITO: semua.filter((p) => p.type === 'DEPOSITO'),
      KREDIT: semua.filter((p) => p.type === 'KREDIT'),
    };
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { featuredImage: true },
    });

    if (!product || product.deletedAt) {
      throw new NotFoundException('Produk tidak ditemukan');
    }

    return product;
  }

  async findBySlug(slug: string) {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: { featuredImage: true },
    });

    if (
      !product ||
      product.deletedAt ||
      product.status !== PostStatus.PUBLISHED
    ) {
      throw new NotFoundException('Produk tidak ditemukan');
    }

    return product;
  }

  async update(id: string, dto: UpdateProductDto, userId: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });

    if (!product || product.deletedAt) {
      throw new NotFoundException('Produk tidak ditemukan');
    }

    const data: any = {};

    if (dto.type) data.type = dto.type;
    if (dto.name) data.name = dto.name;

    const slugSource = dto.slug || dto.name;

    if (slugSource && (dto.slug || dto.name !== product.name)) {
      data.slug = await this.generateUniqueSlug(slugSource, id);
    }

    if (dto.summary !== undefined) data.summary = dto.summary;
    if (dto.content) data.content = cleanHtml(dto.content);
    if (dto.status) data.status = dto.status;
    if (dto.order !== undefined) data.order = dto.order;
    if (dto.featuredImageId !== undefined) {
      data.featuredImageId = dto.featuredImageId || null;
    }

    const hasil = await this.prisma.product.update({
      where: { id },
      data,
      include: { featuredImage: true },
    });

    const baruTerbit =
      dto.status === PostStatus.PUBLISHED &&
      product.status === PostStatus.DRAFT;

    const ditarik =
      dto.status === PostStatus.DRAFT &&
      product.status === PostStatus.PUBLISHED;

    const gantiJenis = dto.type && dto.type !== product.type;

    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: 'Product',
      entityId: id,
      summary: baruTerbit
        ? `Menerbitkan produk: ${hasil.name}`
        : ditarik
          ? `Menarik produk dari publikasi: ${hasil.name}`
          : gantiJenis
            ? `Memindahkan produk ${hasil.name} dari ${LABEL_TIPE[product.type]} ke ${LABEL_TIPE[hasil.type]}`
            : `Mengubah produk: ${hasil.name}`,
      userId,
    });

    return hasil;
  }

  async remove(id: string, userId: string) {
    const product = await this.findOne(id);

    await this.prisma.product.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById: userId },
    });

    await this.audit.catat({
      action: AuditAction.DELETE,
      entity: 'Product',
      entityId: id,
      summary: `Memindahkan produk ${LABEL_TIPE[product.type]} ke tempat sampah: ${product.name}`,
      userId,
    });

    return { message: 'Produk dipindahkan ke tempat sampah' };
  }

  async findTrash() {
    return this.prisma.product.findMany({
      where: { deletedAt: { not: null } },
      orderBy: { deletedAt: 'desc' },
      include: { featuredImage: true },
    });
  }

  async restore(id: string, userId: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });

    if (!product || !product.deletedAt) {
      throw new NotFoundException('Produk tidak ada di tempat sampah');
    }

    await this.prisma.product.update({
      where: { id },
      data: { deletedAt: null, deletedById: null },
    });

    await this.audit.catat({
      action: AuditAction.RESTORE,
      entity: 'Product',
      entityId: id,
      summary: `Memulihkan produk: ${product.name}`,
      userId,
    });

    return { message: 'Produk dipulihkan' };
  }

  async hapusPermanen(id: string, userId: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });

    if (!product || !product.deletedAt) {
      throw new NotFoundException('Produk tidak ada di tempat sampah');
    }

    await this.prisma.product.delete({ where: { id } });

    await this.audit.catat({
      action: AuditAction.DELETE,
      entity: 'Product',
      entityId: id,
      summary: `Menghapus permanen produk: ${product.name}`,
      userId,
    });

    return { message: 'Produk dihapus permanen' };
  }
}

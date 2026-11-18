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

@Injectable()
export class ProductsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  private readonly includeTerstruktur = {
    category: true,
    featuredImage: true,
    requirements: { orderBy: { order: 'asc' as const } },
    benefits: { orderBy: { order: 'asc' as const } },
  };

  private serialisasi(product: any) {
    return {
      ...product,
      type: product.category?.specialType ?? null,
      requirements: product.requirements ?? [],
      benefits: product.benefits ?? [],
      interestRate: product.interestRate?.toString() ?? null,
      minimumAmount: product.minimumAmount?.toString() ?? null,
      adminFee: product.adminFee?.toString() ?? null,
    };
  }

  private validasiStruktur(dto: CreateProductDto | UpdateProductDto) {
    if (
      dto.tenorMonthsMin != null &&
      dto.tenorMonthsMax != null &&
      dto.tenorMonthsMin > dto.tenorMonthsMax
    ) {
      throw new BadRequestException(
        'Tenor minimum tidak boleh lebih besar dari tenor maksimum',
      );
    }
  }

  private daftarTerurut(items?: string[]) {
    return items
      ?.map((text) => text.trim())
      .filter(Boolean)
      .map((text, order) => ({ text, order }));
  }

  private async generateUniqueSlug(name: string, ignoreId?: string) {
    const base = slugify(name);

    if (!base) {
      throw new BadRequestException('Nama tidak bisa dijadikan slug');
    }

    let slug = base;
    let counter = 1;

    while (true) {
      const [existing, category] = await Promise.all([
        this.prisma.product.findUnique({
          where: { slug },
          select: { id: true },
        }),
        this.prisma.productCategory.findUnique({
          where: { slug },
          select: { id: true },
        }),
      ]);

      if ((!existing || existing.id === ignoreId) && !category) break;

      counter += 1;
      slug = `${base}-${counter}`;
    }

    return slug;
  }

  async create(dto: CreateProductDto, userId: string) {
    this.validasiStruktur(dto);
    const category = await this.prisma.productCategory.findUnique({
      where: { id: dto.categoryId },
      select: { id: true, name: true },
    });
    if (!category) {
      throw new NotFoundException('Kategori produk tidak ditemukan');
    }
    const slug = await this.generateUniqueSlug(dto.slug || dto.name);

    const product = await this.prisma.product.create({
      data: {
        categoryId: category.id,
        name: dto.name,
        slug,
        summary: dto.summary,
        content: cleanHtml(dto.content),
        status: dto.status ?? PostStatus.DRAFT,
        order: dto.order ?? 0,
        featuredImageId: dto.featuredImageId ?? null,
        interestRate: dto.interestRate ?? null,
        interestNote: dto.interestNote ?? null,
        minimumAmount: dto.minimumAmount ?? null,
        adminFee: dto.adminFee ?? null,
        tenorMonthsMin: dto.tenorMonthsMin ?? null,
        tenorMonthsMax: dto.tenorMonthsMax ?? null,
        requirements: dto.requirements
          ? { create: this.daftarTerurut(dto.requirements) }
          : undefined,
        benefits: dto.benefits
          ? { create: this.daftarTerurut(dto.benefits) }
          : undefined,
      },
      include: this.includeTerstruktur,
    });
    await this.audit.catat({
      action: AuditAction.CREATE,
      entity: 'Product',
      entityId: product.id,
      summary:
        product.status === PostStatus.PUBLISHED
          ? `Membuat dan menerbitkan produk di kategori ${category.name}: ${product.name}`
          : `Membuat draf produk di kategori ${category.name}: ${product.name}`,
      userId,
    });

    return this.serialisasi(product);
  }

  async findAll() {
    const products = await this.prisma.product.findMany({
      where: { deletedAt: null },
      orderBy: [
        { category: { order: 'asc' } },
        { order: 'asc' },
        { name: 'asc' },
      ],
      include: this.includeTerstruktur,
    });

    return products.map((product) => this.serialisasi(product));
  }

  /** Dikelompokkan berdasarkan slug kategori untuk situs publik. */
  async findPublishedGrouped() {
    const categories = await this.prisma.productCategory.findMany({
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      include: {
        products: {
          where: { status: PostStatus.PUBLISHED, deletedAt: null },
          orderBy: [{ order: 'asc' }, { name: 'asc' }],
          include: this.includeTerstruktur,
        },
      },
    });

    return Object.fromEntries(
      categories.map((category) => [
        category.slug,
        category.products.map((product) => this.serialisasi(product)),
      ]),
    );
  }

  async findOne(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: this.includeTerstruktur,
    });

    if (!product || product.deletedAt) {
      throw new NotFoundException('Produk tidak ditemukan');
    }

    return this.serialisasi(product);
  }

  async findBySlug(slug: string) {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: this.includeTerstruktur,
    });

    if (
      !product ||
      product.deletedAt ||
      product.status !== PostStatus.PUBLISHED
    ) {
      throw new NotFoundException('Produk tidak ditemukan');
    }

    return this.serialisasi(product);
  }

  async update(id: string, dto: UpdateProductDto, userId: string) {
    this.validasiStruktur(dto);
    const product = await this.prisma.product.findUnique({ where: { id } });

    if (!product || product.deletedAt) {
      throw new NotFoundException('Produk tidak ditemukan');
    }

    const data: any = {};

    if (dto.categoryId !== undefined && dto.categoryId !== product.categoryId) {
      const category = await this.prisma.productCategory.findUnique({
        where: { id: dto.categoryId },
        select: { id: true },
      });
      if (!category) {
        throw new NotFoundException('Kategori produk tidak ditemukan');
      }
      data.categoryId = category.id;
    }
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

    if (dto.interestRate !== undefined) data.interestRate = dto.interestRate;
    if (dto.interestNote !== undefined) data.interestNote = dto.interestNote;
    if (dto.minimumAmount !== undefined) data.minimumAmount = dto.minimumAmount;
    if (dto.adminFee !== undefined) data.adminFee = dto.adminFee;
    if (dto.tenorMonthsMin !== undefined)
      data.tenorMonthsMin = dto.tenorMonthsMin;
    if (dto.tenorMonthsMax !== undefined)
      data.tenorMonthsMax = dto.tenorMonthsMax;

    const hasil = await this.prisma.$transaction(async (tx) => {
      if (dto.requirements !== undefined) {
        await tx.productRequirement.deleteMany({ where: { productId: id } });
      }
      if (dto.benefits !== undefined) {
        await tx.productBenefit.deleteMany({ where: { productId: id } });
      }

      await tx.product.update({
        where: { id },
        data,
      });

      if (dto.requirements !== undefined) {
        const items = this.daftarTerurut(dto.requirements) ?? [];
        if (items.length > 0) {
          await tx.productRequirement.createMany({
            data: items.map((item) => ({ ...item, productId: id })),
          });
        }
      }
      if (dto.benefits !== undefined) {
        const items = this.daftarTerurut(dto.benefits) ?? [];
        if (items.length > 0) {
          await tx.productBenefit.createMany({
            data: items.map((item) => ({ ...item, productId: id })),
          });
        }
      }

      return tx.product.findUniqueOrThrow({
        where: { id },
        include: this.includeTerstruktur,
      });
    });

    const baruTerbit =
      dto.status === PostStatus.PUBLISHED &&
      product.status === PostStatus.DRAFT;

    const ditarik =
      dto.status === PostStatus.DRAFT &&
      product.status === PostStatus.PUBLISHED;

    const gantiKategori = Boolean(data.categoryId);

    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: 'Product',
      entityId: id,
      summary: baruTerbit
        ? `Menerbitkan produk: ${hasil.name}`
        : ditarik
          ? `Menarik produk dari publikasi: ${hasil.name}`
          : gantiKategori
            ? `Memindahkan produk ${hasil.name} ke kategori ${hasil.category.name}`
            : `Mengubah produk: ${hasil.name}`,
      userId,
    });

    return this.serialisasi(hasil);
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
      summary: `Memindahkan produk ${product.category.name} ke tempat sampah: ${product.name}`,
      userId,
    });

    return { message: 'Produk dipindahkan ke tempat sampah' };
  }

  async findTrash() {
    return this.prisma.product.findMany({
      where: { deletedAt: { not: null } },
      orderBy: { deletedAt: 'desc' },
      include: { category: true, featuredImage: true },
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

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

const PRODUCT_CATEGORY_SLUGS = ['deposito', 'kredit', 'tabungan'] as const;
type ProductCategorySlug = (typeof PRODUCT_CATEGORY_SLUGS)[number];

@Injectable()
export class ProductsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  private readonly includeTerstruktur = {
    featuredImage: true,
    requirements: { orderBy: { order: 'asc' as const } },
    benefits: { orderBy: { order: 'asc' as const } },
  };

  private serialisasi(product: any) {
    return {
      ...product,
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
    this.validasiStruktur(dto);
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
          ? `Membuat dan menerbitkan produk ${LABEL_TIPE[product.type]}: ${product.name}`
          : `Membuat draf produk ${LABEL_TIPE[product.type]}: ${product.name}`,
      userId,
    });

    return this.serialisasi(product);
  }

  async findAll() {
    const products = await this.prisma.product.findMany({
      where: { deletedAt: null },
      orderBy: [{ type: 'asc' }, { order: 'asc' }],
      include: this.includeTerstruktur,
    });

    return products.map((product) => this.serialisasi(product));
  }

  /** Dikelompokkan per jenis, untuk situs publik. */
  async findPublishedGrouped() {
    const semua = await this.prisma.product.findMany({
      where: { status: PostStatus.PUBLISHED, deletedAt: null },
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      include: this.includeTerstruktur,
    });

    return {
      TABUNGAN: semua
        .filter((p) => p.type === 'TABUNGAN')
        .map((product) => this.serialisasi(product)),
      DEPOSITO: semua
        .filter((p) => p.type === 'DEPOSITO')
        .map((product) => this.serialisasi(product)),
      KREDIT: semua
        .filter((p) => p.type === 'KREDIT')
        .map((product) => this.serialisasi(product)),
    };
  }

  /** Gambar kategori publik diambil dari Media CMS yang nama berkasnya cocok dengan slug kategori. */
  async findCategoryImages() {
    const media = await this.prisma.media.findMany({
      where: {
        mimeType: 'image/webp',
        OR: PRODUCT_CATEGORY_SLUGS.map((slug) => ({
          filename: { contains: slug, mode: 'insensitive' as const },
        })),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        filename: true,
        storedName: true,
        alt: true,
        width: true,
        height: true,
      },
    });

    const images: Partial<Record<ProductCategorySlug, (typeof media)[number]>> = {};
    for (const item of media) {
      const stem = item.filename.replace(/\.[^.]+$/, '');
      const slug = slugify(stem).replace(/-gr$/, '') as ProductCategorySlug;
      if (PRODUCT_CATEGORY_SLUGS.includes(slug) && !images[slug]) {
        images[slug] = item;
      }
    }

    return {
      deposito: images.deposito ?? null,
      kredit: images.kredit ?? null,
      tabungan: images.tabungan ?? null,
    };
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

    if (dto.interestRate !== undefined) data.interestRate = dto.interestRate;
    if (dto.interestNote !== undefined) data.interestNote = dto.interestNote;
    if (dto.minimumAmount !== undefined) data.minimumAmount = dto.minimumAmount;
    if (dto.adminFee !== undefined) data.adminFee = dto.adminFee;
    if (dto.tenorMonthsMin !== undefined) data.tenorMonthsMin = dto.tenorMonthsMin;
    if (dto.tenorMonthsMax !== undefined) data.tenorMonthsMax = dto.tenorMonthsMax;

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

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AuditAction, PostStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { PrismaService } from '../../prisma/prisma.service';
import { slugify } from '../../common/utils/slug.util';
import { CreateProductCategoryDto } from './dto/create-product-category.dto';
import { UpdateProductCategoryDto } from './dto/update-product-category.dto';

const PRODUCT_TYPE_LINK_KEY = {
  TABUNGAN: 'PRODUCT_TABUNGAN',
  DEPOSITO: 'PRODUCT_DEPOSITO',
  KREDIT: 'PRODUCT_KREDIT',
} as const;

@Injectable()
export class ProductCategoriesService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  private async slugTersedia(name: string, ignoreId?: string) {
    const slug = slugify(name.trim());
    if (!slug) {
      throw new BadRequestException('Nama kategori tidak bisa dijadikan URL');
    }

    const [existingCategory, existingProduct] = await Promise.all([
      this.prisma.productCategory.findFirst({
        where: { slug, id: ignoreId ? { not: ignoreId } : undefined },
        select: { id: true },
      }),
      this.prisma.product.findUnique({ where: { slug }, select: { id: true } }),
    ]);

    if (existingCategory) {
      throw new ConflictException('Kategori dengan URL tersebut sudah ada');
    }
    if (existingProduct) {
      throw new ConflictException(
        'URL kategori sudah dipakai produk. Ubah nama kategori agar alamatnya berbeda.',
      );
    }

    return slug;
  }

  private async validasiGambar(imageId?: string | null) {
    if (!imageId) return;

    const media = await this.prisma.media.findUnique({
      where: { id: imageId },
      select: { id: true, mimeType: true },
    });

    if (!media || !media.mimeType.startsWith('image/')) {
      throw new BadRequestException('Gambar kategori tidak ditemukan atau bukan gambar');
    }
  }

  findPublic() {
    return this.prisma.productCategory.findMany({
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        order: true,
        specialType: true,
        image: {
          select: {
            id: true,
            filename: true,
            storedName: true,
            alt: true,
            width: true,
            height: true,
          },
        },
        imageFocalX: true,
        imageFocalY: true,
        metaTitle: true,
        metaDescription: true,
        ogImage: {
          select: {
            id: true,
            filename: true,
            storedName: true,
            alt: true,
            width: true,
            height: true,
          },
        },
      },
    });
  }

  findAllForAdmin() {
    return this.prisma.productCategory.findMany({
      orderBy: [{ order: 'asc' }, { name: 'asc' }],
      include: { image: true, ogImage: true, _count: { select: { products: true } } },
    });
  }

  async findBySlug(slug: string) {
    const category = await this.prisma.productCategory.findUnique({
      where: { slug },
      include: {
        image: true,
        ogImage: true,
        _count: {
          select: {
            products: {
              where: { status: PostStatus.PUBLISHED, deletedAt: null },
            },
          },
        },
      },
    });

    if (!category) {
      throw new NotFoundException('Kategori produk tidak ditemukan');
    }

    return category;
  }

  async create(dto: CreateProductCategoryDto, userId: string) {
    const name = dto.name.trim();
    const slug = await this.slugTersedia(name);
    await this.validasiGambar(dto.imageId);
    await this.validasiGambar(dto.ogImageId);
    const duplicateName = await this.prisma.productCategory.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
      select: { id: true },
    });
    if (duplicateName) {
      throw new ConflictException('Kategori dengan nama tersebut sudah ada');
    }

    const category = await this.prisma.productCategory.create({
      data: {
        name,
        slug,
        description: dto.description?.trim() || null,
        order: dto.order ?? 0,
        imageId: dto.imageId ?? null,
        imageFocalX: dto.imageFocalX ?? 50,
        imageFocalY: dto.imageFocalY ?? 50,
        metaTitle: dto.metaTitle?.trim() || null,
        metaDescription: dto.metaDescription?.trim() || null,
        ogImageId: dto.ogImageId ?? null,
      },
      include: { image: true, ogImage: true, _count: { select: { products: true } } },
    });

    await this.audit.catat({
      action: AuditAction.CREATE,
      entity: 'ProductCategory',
      entityId: category.id,
      summary: `Membuat kategori produk: ${category.name}`,
      userId,
    });

    return category;
  }

  async update(id: string, dto: UpdateProductCategoryDto, userId: string) {
    const category = await this.prisma.productCategory.findUnique({
      where: { id },
    });
    if (!category) {
      throw new NotFoundException('Kategori produk tidak ditemukan');
    }

    const data: {
      name?: string;
      slug?: string;
      description?: string | null;
      order?: number;
      imageId?: string | null;
      imageFocalX?: number;
      imageFocalY?: number;
      metaTitle?: string | null;
      metaDescription?: string | null;
      ogImageId?: string | null;
    } = {};

    if (dto.name !== undefined && dto.name.trim() !== category.name) {
      const name = dto.name.trim();
      const slug = await this.slugTersedia(name, id);
      const duplicateName = await this.prisma.productCategory.findFirst({
        where: {
          name: { equals: name, mode: 'insensitive' },
          id: { not: id },
        },
        select: { id: true },
      });
      if (duplicateName) {
        throw new ConflictException('Kategori dengan nama tersebut sudah ada');
      }
      data.name = name;
      data.slug = slug;
    }

    if (dto.description !== undefined) {
      data.description = dto.description.trim() || null;
    }
    if (dto.order !== undefined) data.order = dto.order;

    if (dto.imageId !== undefined) {
      await this.validasiGambar(dto.imageId);
      data.imageId = dto.imageId;

      if (dto.imageId !== category.imageId) {
        data.imageFocalX = dto.imageFocalX ?? 50;
        data.imageFocalY = dto.imageFocalY ?? 50;
      }
    }
    if (dto.imageFocalX !== undefined) data.imageFocalX = dto.imageFocalX;
    if (dto.imageFocalY !== undefined) data.imageFocalY = dto.imageFocalY;
    if (dto.metaTitle !== undefined) data.metaTitle = dto.metaTitle.trim() || null;
    if (dto.metaDescription !== undefined) {
      data.metaDescription = dto.metaDescription.trim() || null;
    }
    if (dto.ogImageId !== undefined) {
      await this.validasiGambar(dto.ogImageId);
      data.ogImageId = dto.ogImageId;
    }

    const updated = await this.prisma.productCategory.update({
      where: { id },
      data,
      include: { image: true, ogImage: true, _count: { select: { products: true } } },
    });

    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: 'ProductCategory',
      entityId: id,
      summary:
        data.slug && data.slug !== category.slug
          ? `Mengubah kategori produk "${category.name}" menjadi ${updated.name}; URL berubah dari /produk/${category.slug} ke /produk/${updated.slug}`
          : `Mengubah kategori produk: ${updated.name}`,
      userId,
    });

    return updated;
  }

  async remove(id: string, userId: string) {
    const category = await this.prisma.productCategory.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });
    if (!category) {
      throw new NotFoundException('Kategori produk tidak ditemukan');
    }
    if (category._count.products > 0) {
      throw new ConflictException(
        `Pindahkan atau hapus permanen ${category._count.products} produk terkait sebelum menghapus kategori ini.`,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      if (category.specialType) {
        await tx.pageStaticMenuLink.deleteMany({
          where: { key: PRODUCT_TYPE_LINK_KEY[category.specialType] },
        });
      }
      await tx.productCategory.delete({ where: { id } });
    });
    await this.audit.catat({
      action: AuditAction.DELETE,
      entity: 'ProductCategory',
      entityId: id,
      summary: `Menghapus kategori produk: ${category.name}`,
      userId,
    });

    return { message: `Kategori "${category.name}" berhasil dihapus` };
  }
}

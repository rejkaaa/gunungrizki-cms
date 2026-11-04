import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PostStatus, Prisma, Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { slugify } from '../../common/utils/slug.util';
import { cleanHtml } from '../../common/utils/sanitize.util';
import { RevisionsService } from '../revisions/revisions.service';
import { AuditAction } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { randomBytes } from 'crypto';

@Injectable()
export class PostsService {
  constructor(
    private prisma: PrismaService,
    private revisions: RevisionsService,
    private audit: AuditService,
  ) {}

  async findAll(page = 1, limit = 10, categoryId?: string) {
    const skip = (page - 1) * limit;

    const where = {
      deletedAt: null,
      ...(categoryId ? { categoryId } : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.post.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          author: { select: { id: true, name: true } },
          featuredImage: true,
          ogImage: true,
          category: { select: { id: true, name: true, slug: true } },
        },
      }),
      this.prisma.post.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findPublished(categorySlug?: string) {
    return this.prisma.post.findMany({
      where: {
        status: PostStatus.PUBLISHED,
        deletedAt: null,
        ...(categorySlug ? { category: { slug: categorySlug } } : {}),
      },
      orderBy: { publishedAt: 'desc' },
      include: {
        author: { select: { id: true, name: true } },
        featuredImage: true,
        ogImage: true,
        gallery: {
          orderBy: { order: 'asc' },
          include: { media: true },
        },
        category: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  async findBySlug(slug: string) {
    const post = await this.prisma.post.findUnique({
      where: { slug },
      include: {
        author: { select: { id: true, name: true } },
        featuredImage: true,
        ogImage: true,
        gallery: {
          orderBy: { order: 'asc' },
          include: { media: true },
        },
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    if (!post || post.deletedAt || post.status !== PostStatus.PUBLISHED) {
      throw new NotFoundException('Artikel tidak ditemukan');
    }

    return post;
  }

  async findOne(id: string) {
    const post = await this.prisma.post.findUnique({
      where: { id },
      include: {
        author: { select: { id: true, name: true } },
        featuredImage: true,
        ogImage: true,
        category: { select: { id: true, name: true, slug: true } },
        gallery: {
          orderBy: { order: 'asc' },
          include: { media: true },
        },
      },
    });
    if (!post || post.deletedAt) {
      throw new NotFoundException('Artikel tidak ditemukan');
    }
    return post;
  }

  private async generateUniqueSlug(title: string, ignoreId?: string) {
    const base = slugify(title);

    if (!base) {
      throw new BadRequestException('Judul tidak bisa dijadikan slug');
    }

    let slug = base;
    let counter = 1;

    while (true) {
      const existing = await this.prisma.post.findUnique({ where: { slug } });

      if (!existing || existing.id === ignoreId) break;

      counter += 1;
      slug = `${base}-${counter}`;
    }

    return slug;
  }

  async create(dto: CreatePostDto, userId: string) {
    const slug = await this.generateUniqueSlug(dto.slug || dto.title);
    const status = dto.status ?? PostStatus.DRAFT;

    const post = await this.prisma.post.create({
      data: {
        title: dto.title,
        slug,
        excerpt: dto.excerpt,
        metaTitle: dto.metaTitle ?? null,
        metaDescription: dto.metaDescription ?? null,
        content: cleanHtml(dto.content),
        status,
        publishedAt: status === PostStatus.PUBLISHED ? new Date() : null,
        authorId: userId,

        featuredImageId: dto.featuredImageId ?? null,
        ogImageId: dto.ogImageId ?? null,
        categoryId: dto.categoryId ?? null,

        gallery: dto.galleryIds?.length
          ? {
              create: dto.galleryIds.map((mediaId, index) => ({
                mediaId,
                order: index,
              })),
            }
          : undefined,
      },
      include: {
        author: { select: { id: true, name: true } },
        featuredImage: true,
        ogImage: true,
        gallery: {
          orderBy: { order: 'asc' },
          include: { media: true },
        },
        category: { select: { id: true, name: true, slug: true } },
      },
    });
    await this.audit.catat({
      action: AuditAction.CREATE,
      entity: 'Post',
      entityId: post.id,
      summary:
        status === PostStatus.PUBLISHED
          ? `Membuat dan menerbitkan artikel: ${post.title}`
          : `Membuat draf artikel: ${post.title}`,
      userId,
    });
    return post;
  }

  async update(id: string, dto: UpdatePostDto, userId: string, userRole: Role) {
    const post = await this.prisma.post.findUnique({ where: { id } });

    if (!post) {
      throw new NotFoundException('Artikel tidak ditemukan');
    }

    if (userRole !== Role.ADMIN && post.authorId !== userId) {
      throw new ForbiddenException('Anda hanya bisa mengubah artikel sendiri');
    }

    const data: any = {};

    if (dto.title) {
      data.title = dto.title;
    }

    const slugSource = dto.slug || dto.title;

    if (slugSource && (dto.slug || dto.title !== post.title)) {
      data.slug = await this.generateUniqueSlug(slugSource, id);
    }

    if (dto.excerpt !== undefined) data.excerpt = dto.excerpt;
    if (dto.metaTitle !== undefined) data.metaTitle = dto.metaTitle || null;
    if (dto.metaDescription !== undefined) {
      data.metaDescription = dto.metaDescription || null;
    }
    if (dto.content) data.content = cleanHtml(dto.content);

    if (dto.status) {
      data.status = dto.status;

      if (dto.status === PostStatus.PUBLISHED && !post.publishedAt) {
        data.publishedAt = new Date();
      }
    }

    if (dto.featuredImageId !== undefined) {
      data.featuredImageId = dto.featuredImageId || null;
    }
    if (dto.ogImageId !== undefined) data.ogImageId = dto.ogImageId || null;

    if (dto.galleryIds) {
      await this.prisma.postMedia.deleteMany({
        where: { postId: id },
      });

      data.gallery = {
        create: dto.galleryIds.map((mediaId, index) => ({
          mediaId,
          order: index,
        })),
      };
    }

    if (dto.categoryId !== undefined) {
      data.categoryId = dto.categoryId || null;
    }

    await this.revisions.snapshot(id, userId);

    const hasil = await this.prisma.post.update({
      where: { id },
      data,
      include: {
        author: { select: { id: true, name: true } },
        featuredImage: true,
        ogImage: true,
        gallery: {
          orderBy: { order: 'asc' },
          include: { media: true },
        },
        category: { select: { id: true, name: true, slug: true } },
      },
    });
    const baruTerbit =
      dto.status === PostStatus.PUBLISHED && post.status === PostStatus.DRAFT;

    const baruJadiDraf =
      dto.status === PostStatus.DRAFT && post.status === PostStatus.PUBLISHED;

    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: 'Post',
      entityId: id,
      summary: baruTerbit
        ? `Menerbitkan artikel: ${hasil.title}`
        : baruJadiDraf
          ? `Menarik artikel dari publikasi: ${hasil.title}`
          : `Mengubah artikel: ${hasil.title}`,
      userId,
    });

    return hasil;
  }

  async remove(id: string, userId: string, userRole: Role) {
    const post = await this.prisma.post.findUnique({ where: { id } });

    if (!post || post.deletedAt) {
      throw new NotFoundException('Artikel tidak ditemukan');
    }

    if (userRole !== Role.ADMIN && post.authorId !== userId) {
      throw new ForbiddenException('Anda hanya bisa menghapus artikel sendiri');
    }

    await this.prisma.post.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById: userId },
    });

    await this.audit.catat({
      action: AuditAction.DELETE,
      entity: 'Post',
      entityId: id,
      summary: `Memindahkan artikel ke tempat sampah: ${post.title}`,
      userId,
    });

    return { message: 'Artikel dipindahkan ke tempat sampah' };
  }

  async generatePreviewToken(id: string, userId: string, userRole: Role) {
    const post = await this.prisma.post.findUnique({ where: { id } });

    if (!post || post.deletedAt) {
      throw new NotFoundException('Artikel tidak ditemukan');
    }

    if (userRole !== Role.ADMIN && post.authorId !== userId) {
      throw new ForbiddenException(
        'Anda hanya bisa membagikan artikel sendiri',
      );
    }

    if (post.previewToken) {
      return { previewToken: post.previewToken };
    }

    const previewToken = randomBytes(24).toString('hex');

    await this.prisma.post.update({
      where: { id },
      data: { previewToken },
    });

    return { previewToken };
  }

  async revokePreviewToken(id: string) {
    await this.prisma.post.update({
      where: { id },
      data: { previewToken: null },
    });

    return { message: 'Tautan pratinjau dinonaktifkan' };
  }

  async findByPreviewToken(token: string) {
    const post = await this.prisma.post.findUnique({
      where: { previewToken: token },
      include: {
        author: { select: { id: true, name: true } },
        featuredImage: true,
        ogImage: true,
        category: { select: { id: true, name: true, slug: true } },
        gallery: {
          orderBy: { order: 'asc' },
          include: { media: true },
        },
      },
    });

    if (!post || post.deletedAt) {
      throw new NotFoundException('Tautan pratinjau tidak berlaku');
    }

    return post;
  }

  // search artikel web
  async searchPublished(params: {
    q?: string;
    categorySlug?: string;
    page?: number;
    limit?: number;
  }) {
    const page = params.page ?? 1;
    const limit = params.limit ?? 9;
    const skip = (page - 1) * limit;

    const q = params.q?.trim();

    const where: Prisma.PostWhereInput = {
      status: PostStatus.PUBLISHED,
      deletedAt: null,
      ...(params.categorySlug
        ? { category: { slug: params.categorySlug } }
        : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { excerpt: { contains: q, mode: 'insensitive' } },
              { content: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.post.findMany({
        where,
        skip,
        take: limit,
        orderBy: { publishedAt: 'desc' },
        include: {
          author: { select: { id: true, name: true } },
          featuredImage: true,
          ogImage: true,
          gallery: {
            orderBy: { order: 'asc' },
            include: { media: true },
          },
          category: { select: { id: true, name: true, slug: true } },
        },
      }),
      this.prisma.post.count({ where }),
    ]);

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findRelated(postId: string, limit = 3) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { categoryId: true, deletedAt: true },
    });

    if (!post || post.deletedAt) return [];

    const include = {
      featuredImage: true,
      ogImage: true,
      gallery: {
        orderBy: { order: 'asc' as const },
        include: { media: true },
      },
      author: { select: { id: true, name: true } },
      category: { select: { id: true, name: true, slug: true } },
    };

    const sekategori = post.categoryId
      ? await this.prisma.post.findMany({
          where: {
            status: PostStatus.PUBLISHED,
            deletedAt: null,
            categoryId: post.categoryId,
            id: { not: postId },
          },
          orderBy: { publishedAt: 'desc' },
          take: limit,
          include,
        })
      : [];

    if (sekategori.length >= limit) return sekategori;

    const pelengkap = await this.prisma.post.findMany({
      where: {
        status: PostStatus.PUBLISHED,
        deletedAt: null,
        id: {
          not: postId,
          notIn: sekategori.map((item) => item.id),
        },
      },
      orderBy: { publishedAt: 'desc' },
      take: limit - sekategori.length,
      include,
    });
    return [...sekategori, ...pelengkap];
  }

  async findTrash() {
    return this.prisma.post.findMany({
      where: { deletedAt: { not: null } },
      orderBy: { deletedAt: 'desc' },
      include: {
        author: { select: { id: true, name: true } },
      },
    });
  }

  async restore(id: string, userId: string) {
    const post = await this.prisma.post.findUnique({ where: { id } });

    if (!post || !post.deletedAt) {
      throw new NotFoundException('Artikel tidak ada di tempat sampah');
    }

    await this.prisma.post.update({
      where: { id },
      data: { deletedAt: null, deletedById: null },
    });

    await this.audit.catat({
      action: AuditAction.RESTORE,
      entity: 'Post',
      entityId: id,
      summary: `Memulihkan artikel: ${post.title}`,
      userId,
    });

    return { message: 'Artikel dipulihkan' };
  }

  async hapusPermanen(id: string, userId: string) {
    const post = await this.prisma.post.findUnique({ where: { id } });

    if (!post || !post.deletedAt) {
      throw new NotFoundException('Artikel tidak ada di tempat sampah');
    }

    await this.prisma.post.delete({ where: { id } });

    await this.audit.catat({
      action: AuditAction.DELETE,
      entity: 'Post',
      entityId: id,
      summary: `Menghapus permanen artikel: ${post.title}`,
      userId,
    });

    return { message: 'Artikel dihapus permanen' };
  }
}

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PostStatus, Role } from '@prisma/client';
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

    const where = categoryId ? { categoryId } : {};

    const [data, total] = await Promise.all([
      this.prisma.post.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          author: { select: { id: true, name: true } },
          featuredImage: true,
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
        ...(categorySlug ? { category: { slug: categorySlug } } : {}),
      },
      orderBy: { publishedAt: 'desc' },
      include: {
        author: { select: { id: true, name: true } },
        featuredImage: true,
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
        gallery: {
          orderBy: { order: 'asc' },
          include: { media: true },
        },
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    if (!post) {
      throw new NotFoundException(
        `Artikel dengan slug "${slug}" tidak ditemukan`,
      );
    }

    return post;
  }

  async findOne(id: string) {
    const post = await this.prisma.post.findUnique({
      where: { id },
      include: {
        author: { select: { id: true, name: true } },
        featuredImage: true,
        category: { select: { id: true, name: true, slug: true } },
        gallery: {
          orderBy: { order: 'asc' },
          include: { media: true },
        },
      },
    });
    if (!post) throw new NotFoundException('Artikel tidak ditemukan');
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
        content: cleanHtml(dto.content),
        status,
        publishedAt: status === PostStatus.PUBLISHED ? new Date() : null,
        authorId: userId,

        featuredImageId: dto.featuredImageId ?? null,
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
    const post = await this.prisma.post.delete({ where: { id } });

    await this.audit.catat({
      action: AuditAction.DELETE,
      entity: 'Post',
      entityId: id,
      summary: `Menghapus artikel: ${post.title}`,
      userId,
    });

    return { message: 'Artikel berhasil dihapus' };
  }

  async generatePreviewToken(id: string, userId: string, userRole: Role) {
    const post = await this.prisma.post.findUnique({ where: { id } });

    if (!post) {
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
        category: { select: { id: true, name: true, slug: true } },
        gallery: {
          orderBy: { order: 'asc' },
          include: { media: true },
        },
      },
    });

    if (!post) {
      throw new NotFoundException('Tautan pratinjau tidak berlaku');
    }

    return post;
  }
}

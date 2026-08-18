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

@Injectable()
export class PostsService {
  constructor(private prisma: PrismaService) {}

  async findAll(page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.post.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          author: { select: { id: true, name: true } },
        },
      }),
      this.prisma.post.count(),
    ]);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findPublished() {
    return this.prisma.post.findMany({
      where: { status: PostStatus.PUBLISHED },
      orderBy: { publishedAt: 'desc' },
      include: {
        author: { select: { id: true, name: true } },
        featuredImage: true,
        gallery: {
          orderBy: { order: 'asc' },
          include: { media: true },
        },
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
      },
    });

    if (!post) {
      throw new NotFoundException(
        `Artikel dengan slug "${slug}" tidak ditemukan`,
      );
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

    return this.prisma.post.create({
      data: {
        title: dto.title,
        slug,
        excerpt: dto.excerpt,
        content: cleanHtml(dto.content),
        status,
        publishedAt: status === PostStatus.PUBLISHED ? new Date() : null,
        authorId: userId,

        featuredImageId: dto.featuredImageId ?? null,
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
      },
    });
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

    return this.prisma.post.update({
      where: { id },
      data,
      include: {
        author: { select: { id: true, name: true } },
        featuredImage: true,
        gallery: {
          orderBy: { order: 'asc' },
          include: { media: true },
        },
      },
    });
  }

  async remove(id: string, userId: string, userRole: Role) {
    const post = await this.prisma.post.findUnique({ where: { id } });

    if (!post) {
      throw new NotFoundException('Artikel tidak ditemukan');
    }

    if (userRole !== Role.ADMIN && post.authorId !== userId) {
      throw new ForbiddenException('Anda hanya bisa menghapus artikel sendiri');
    }

    await this.prisma.post.delete({ where: { id } });

    return { message: 'Artikel berhasil dihapus' };
  }
}

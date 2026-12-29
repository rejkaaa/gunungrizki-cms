import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PostStatus, Prisma, Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { slugify } from '../../common/utils/slug.util';
import { RedirectsService } from '../redirects/redirects.service';
import { cleanHtml } from '../../common/utils/sanitize.util';
import { RevisionsService } from '../revisions/revisions.service';
import { AuditAction } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { randomBytes, randomUUID } from 'crypto';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  BulkPostActionDto,
  SavePostDraftDto,
} from './dto/save-post-draft.dto';

const AWARDS_CATEGORY_SLUG = 'penghargaan';
const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const POST_EDITOR_INCLUDE = {
  author: { select: { id: true, name: true } },
  featuredImage: true,
  ogImage: true,
  categories: { orderBy: { order: 'asc' }, select: { id: true, name: true, slug: true } },
  gallery: {
    orderBy: { order: 'asc' },
    include: { media: true },
  },
  workingDraft: {
    include: {
      updatedBy: { select: { id: true, name: true } },
      featuredImage: true,
      ogImage: true,
      categories: { orderBy: { order: 'asc' }, select: { id: true, name: true, slug: true } },
      gallery: {
        orderBy: { order: 'asc' },
        include: { media: true },
      },
    },
  },
} satisfies Prisma.PostInclude;

function withoutPreviewToken<T extends { previewToken: string | null }>(post: T) {
  const { previewToken: _previewToken, ...publicPost } = post;
  return publicPost;
}

type PostCategory = { id: string; name: string; slug: string };

function withCategoryResponse<T extends { categories: PostCategory[] }>(record: T) {
  const primary = record.categories[0] ?? null;
  return {
    ...record,
    categoryIds: record.categories.map((category) => category.id),
    // Single-category response fields remain as compatibility aliases.
    categoryId: primary?.id ?? null,
    category: primary,
  };
}

function withPostCategoryResponse<
  T extends {
    categories: PostCategory[];
    workingDraft?: ({ categories: PostCategory[] } & object) | null;
  },
>(post: T) {
  return {
    ...withCategoryResponse(post),
    ...(post.workingDraft
      ? { workingDraft: withCategoryResponse(post.workingDraft) }
      : {}),
  };
}

@Injectable()
export class PostsService {
  constructor(
    private prisma: PrismaService,
    private revisions: RevisionsService,
    private audit: AuditService,
    private redirects: RedirectsService,
  ) {}

  private resolveCategoryIds(
    dto: { categoryIds?: string[]; categoryId?: string | null },
    fallback: string[],
  ) {
    if (dto.categoryIds !== undefined) return [...new Set(dto.categoryIds)].sort();
    if (dto.categoryId !== undefined) return dto.categoryId ? [dto.categoryId] : [];
    return fallback;
  }

  private async assertCategoriesExist(categoryIds: string[]) {
    if (!categoryIds.length) return;
    const found = await this.prisma.category.findMany({
      where: { id: { in: categoryIds } },
      select: { id: true },
    });
    if (found.length !== categoryIds.length) {
      throw new BadRequestException('Satu atau beberapa kategori artikel tidak ditemukan');
    }
  }

  async findAll(
    page = 1,
    limit = 20,
    categoryId?: string,
    search?: string,
    view = 'ALL',
    publishedYear?: number,
    sort = 'UPDATED_DESC',
  ) {
    const skip = (page - 1) * limit;
    const q = search?.trim();
    const baseConditions: Prisma.PostWhereInput[] = [{ deletedAt: null }];
    if (categoryId) {
      baseConditions.push({
        OR: [
          { workingDraft: { is: { categories: { some: { id: categoryId } } } } },
          { AND: [{ categories: { some: { id: categoryId } } }, { workingDraft: { is: null } }] },
        ],
      });
    }
    if (q) {
      baseConditions.push({
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { slug: { contains: q, mode: 'insensitive' } },
          { workingDraft: { is: { title: { contains: q, mode: 'insensitive' } } } },
          { workingDraft: { is: { slug: { contains: q, mode: 'insensitive' } } } },
        ],
      });
    }

    const statusCondition: Prisma.PostWhereInput[] = [];
    if (view === 'PUBLISHED') statusCondition.push({ status: PostStatus.PUBLISHED });
    if (view === 'DRAFT') {
      statusCondition.push({
        status: PostStatus.DRAFT,
        NOT: { workingDraft: { is: { scheduledAt: { not: null } } } },
      });
    }
    if (view === 'SCHEDULED') {
      statusCondition.push({ workingDraft: { is: { scheduledAt: { not: null } } } });
    }
    if (view === 'PUBLISHED' && publishedYear !== undefined) {
      const startOfYear = new Date(Date.UTC(publishedYear, 0, 1) - WIB_OFFSET_MS);
      const startOfNextYear = new Date(Date.UTC(publishedYear + 1, 0, 1) - WIB_OFFSET_MS);
      statusCondition.push({
        publishedAt: { gte: startOfYear, lt: startOfNextYear },
      });
    }
    const where: Prisma.PostWhereInput = {
      AND: [...baseConditions, ...statusCondition],
    };

    const orderBy: Prisma.PostOrderByWithRelationInput[] =
      sort === 'PUBLISHED_ASC'
        ? [
            { publishedAt: { sort: 'asc', nulls: 'last' } },
            { updatedAt: 'desc' },
          ]
        : sort === 'PUBLISHED_DESC'
          ? [
              { publishedAt: { sort: 'desc', nulls: 'last' } },
              { updatedAt: 'desc' },
            ]
          : [{ updatedAt: 'desc' }];

    const countsWhere: Prisma.PostWhereInput = { AND: baseConditions };
    const [counts, publishedCount, draftCount, scheduledCount] = await Promise.all([
      this.prisma.post.count({ where: countsWhere }),
      this.prisma.post.count({ where: { AND: [...baseConditions, { status: PostStatus.PUBLISHED }] } }),
      this.prisma.post.count({
        where: {
          AND: [
            ...baseConditions,
            { status: PostStatus.DRAFT },
            { NOT: { workingDraft: { is: { scheduledAt: { not: null } } } } },
          ],
        },
      }),
      this.prisma.post.count({
        where: {
          AND: [
            ...baseConditions,
            { workingDraft: { is: { scheduledAt: { not: null } } } },
          ],
        },
      }),
    ]);

    const publishedDatesQuery = view === 'PUBLISHED'
      ? this.prisma.post.findMany({
          where: {
            deletedAt: null,
            status: PostStatus.PUBLISHED,
            publishedAt: { not: null },
          },
          select: { publishedAt: true },
        })
      : Promise.resolve([]);
    const [data, total, publishedDates] = await Promise.all([
      this.prisma.post.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: POST_EDITOR_INCLUDE,
      }),
      this.prisma.post.count({ where }),
      publishedDatesQuery,
    ]);
    const years = [...new Set(
      publishedDates.flatMap(({ publishedAt }) =>
        publishedAt
          ? [new Date(publishedAt.getTime() + WIB_OFFSET_MS).getUTCFullYear()]
          : [],
      ),
    )].sort((a, b) => b - a);
    return {
      data: data.map(withPostCategoryResponse),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        years,
        counts: {
          all: counts,
          published: publishedCount,
          draft: draftCount,
          scheduled: scheduledCount,
        },
      },
    };
  }

  async findPublished(categorySlug?: string) {
    const where: Prisma.PostWhereInput = {
      status: PostStatus.PUBLISHED,
      deletedAt: null,
      ...(categorySlug
        ? {
            categories: { some: { slug: categorySlug } },
            ...(categorySlug === AWARDS_CATEGORY_SLUG
              ? {}
              : { NOT: { categories: { some: { slug: AWARDS_CATEGORY_SLUG } } } }),
          }
        : {}),
    };
    const posts = await this.prisma.post.findMany({
      where,
      orderBy: { publishedAt: 'desc' },
      include: {
        author: { select: { id: true, name: true } },
        featuredImage: true,
        ogImage: true,
        gallery: {
          orderBy: { order: 'asc' },
          include: { media: true },
        },
        categories: { orderBy: { order: 'asc' }, select: { id: true, name: true, slug: true } },
      },
    });
    return posts.map((post) => withCategoryResponse(withoutPreviewToken(post)));
  }

  async findPublishedSummary(categorySlug?: string) {
    const where: Prisma.PostWhereInput = {
      status: PostStatus.PUBLISHED,
      deletedAt: null,
      ...(categorySlug
        ? {
            categories: { some: { slug: categorySlug } },
            ...(categorySlug === AWARDS_CATEGORY_SLUG
              ? {}
              : { NOT: { categories: { some: { slug: AWARDS_CATEGORY_SLUG } } } }),
          }
        : {}),
    };

    const posts = await this.prisma.post.findMany({
      where,
      orderBy: { publishedAt: 'desc' },
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        publishedAt: true,
        updatedAt: true,
        noindex: true,
        featuredImageFocalX: true,
        featuredImageFocalY: true,
        featuredImage: {
          select: { id: true, filename: true, storedName: true, alt: true, width: true, height: true },
        },
        gallery: {
          orderBy: { order: 'asc' },
          select: {
            order: true,
            media: {
              select: { id: true, filename: true, storedName: true, alt: true, width: true, height: true },
            },
          },
        },
        categories: {
          orderBy: { order: 'asc' },
          select: { id: true, name: true, slug: true },
        },
      },
    });

    return posts.map((post) => withCategoryResponse(post));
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
        categories: { orderBy: { order: 'asc' }, select: { id: true, name: true, slug: true } },
      },
    });

    if (!post || post.deletedAt || post.status !== PostStatus.PUBLISHED) {
      throw new NotFoundException('Artikel tidak ditemukan');
    }

    return withCategoryResponse(withoutPreviewToken(post));
  }

  async findOne(id: string) {
    const post = await this.prisma.post.findUnique({
      where: { id },
      include: POST_EDITOR_INCLUDE,
    });
    if (!post || post.deletedAt) {
      throw new NotFoundException('Artikel tidak ditemukan');
    }
    return withPostCategoryResponse(post);
  }

  private async snapshotState(
    postId: string,
    state: {
      title: string;
      slug: string;
      excerpt: string | null;
      content: string;
      metaTitle: string | null;
      metaDescription: string | null;
      categoryIds: string[];
      featuredImageId: string | null;
      featuredImageFocalX: number;
      featuredImageFocalY: number;
      ogImageId: string | null;
      galleryIds: string[];
    },
    editedById: string,
  ) {
    if (!state.title.trim() && !state.content.trim()) return;
    const last = await this.prisma.postRevision.findFirst({
      where: { postId },
      orderBy: { createdAt: 'desc' },
    });
    const now = Date.now();
    if (last && now - last.createdAt.getTime() < 5 * 60 * 1000) return;

    const serialized = JSON.stringify(state);
    if (last?.snapshot && JSON.stringify(last.snapshot) === serialized) return;
    if (
      !last?.snapshot && last && last.title === state.title &&
      last.slug === state.slug && last.excerpt === state.excerpt &&
      last.content === state.content
    ) return;

    await this.prisma.postRevision.create({
      data: {
        postId,
        title: state.title,
        slug: state.slug,
        excerpt: state.excerpt,
        content: state.content,
        snapshot: state as Prisma.InputJsonValue,
        editedById,
      },
    });
    const oldRevisions = await this.prisma.postRevision.findMany({
      where: { postId },
      orderBy: { createdAt: 'desc' },
      skip: 20,
      select: { id: true },
    });
    if (oldRevisions.length) {
      await this.prisma.postRevision.deleteMany({
        where: { id: { in: oldRevisions.map((revision) => revision.id) } },
      });
    }
  }

  async createWorkingDraft(userId: string) {
    const placeholderSlug = `draft-${randomUUID()}`;
    const post = await this.prisma.$transaction(async (tx) => {
      const created = await tx.post.create({
        data: {
          title: 'Artikel baru',
          slug: placeholderSlug,
          content: '',
          status: PostStatus.DRAFT,
          authorId: userId,
        },
      });
      await tx.postWorkingDraft.create({
        data: {
          postId: created.id,
          title: '',
          slug: '',
          content: '',
          updatedById: userId,
        },
      });
      return created;
    });

    await this.audit.catat({
      action: AuditAction.CREATE,
      entity: 'Post',
      entityId: post.id,
      summary: 'Membuat draf artikel baru',
      userId,
    });
    return this.findOne(post.id);
  }

  async saveWorkingDraft(id: string, dto: SavePostDraftDto, userId: string) {
    const post = await this.prisma.post.findUnique({
      where: { id },
      include: {
        workingDraft: {
          include: {
            categories: { orderBy: { order: 'asc' }, select: { id: true, name: true, slug: true } },
            gallery: { orderBy: { order: 'asc' } },
          },
        },
        categories: { orderBy: { order: 'asc' }, select: { id: true, name: true, slug: true } },
        gallery: { orderBy: { order: 'asc' } },
      },
    });
    if (!post || post.deletedAt) throw new NotFoundException('Artikel tidak ditemukan');

    const current = post.workingDraft;
    const currentCategoryIds = (current?.categories ?? post.categories).map((category) => category.id).sort();
    const categoryIds = this.resolveCategoryIds(dto, currentCategoryIds);
    await this.assertCategoriesExist(categoryIds);
    const currentFeaturedImageId = current ? current.featuredImageId : post.featuredImageId;
    const currentFeaturedImageFocalX = current ? current.featuredImageFocalX : post.featuredImageFocalX;
    const currentFeaturedImageFocalY = current ? current.featuredImageFocalY : post.featuredImageFocalY;
    const nextFeaturedImageId =
      dto.featuredImageId === undefined ? currentFeaturedImageId : dto.featuredImageId || null;
    const nextFeaturedImageFocalX =
      nextFeaturedImageId === null
        ? 50
        : dto.featuredImageFocalX ??
          (nextFeaturedImageId === currentFeaturedImageId ? currentFeaturedImageFocalX : 50);
    const nextFeaturedImageFocalY =
      nextFeaturedImageId === null
        ? 50
        : dto.featuredImageFocalY ??
          (nextFeaturedImageId === currentFeaturedImageId ? currentFeaturedImageFocalY : 50);

    if (current) {
      const currentState = {
        title: current.title,
        slug: current.slug,
        excerpt: current.excerpt,
        content: current.content,
        metaTitle: current.metaTitle,
        metaDescription: current.metaDescription,
        categoryIds: currentCategoryIds,
        featuredImageId: current.featuredImageId,
        featuredImageFocalX: current.featuredImageFocalX,
        featuredImageFocalY: current.featuredImageFocalY,
        ogImageId: current.ogImageId,
        galleryIds: current.gallery.map((item) => item.mediaId),
      };
      const nextState = {
        title: dto.title ?? current.title,
        slug: dto.slug ?? current.slug,
        excerpt: dto.excerpt === undefined ? current.excerpt : dto.excerpt || null,
        content: dto.content === undefined ? current.content : cleanHtml(dto.content),
        metaTitle: dto.metaTitle === undefined ? current.metaTitle : dto.metaTitle || null,
        metaDescription:
          dto.metaDescription === undefined ? current.metaDescription : dto.metaDescription || null,
        categoryIds,
        featuredImageId: nextFeaturedImageId,
        featuredImageFocalX: nextFeaturedImageFocalX,
        featuredImageFocalY: nextFeaturedImageFocalY,
        ogImageId: dto.ogImageId === undefined ? current.ogImageId : dto.ogImageId || null,
        galleryIds: dto.galleryIds ?? currentState.galleryIds,
      };
      if (JSON.stringify(nextState) !== JSON.stringify(currentState)) {
        await this.snapshotState(id, currentState, userId);
      }
    }

    const state = {
      title: dto.title ?? current?.title ?? post.title,
      slug: dto.slug ?? current?.slug ?? post.slug,
      excerpt: dto.excerpt === undefined ? current?.excerpt ?? post.excerpt : dto.excerpt || null,
      content: dto.content === undefined ? current?.content ?? post.content : cleanHtml(dto.content),
      metaTitle: dto.metaTitle === undefined ? current?.metaTitle ?? post.metaTitle : dto.metaTitle || null,
      metaDescription:
        dto.metaDescription === undefined
          ? current?.metaDescription ?? post.metaDescription
          : dto.metaDescription || null,
      featuredImageId: nextFeaturedImageId,
      featuredImageFocalX: nextFeaturedImageFocalX,
      featuredImageFocalY: nextFeaturedImageFocalY,
      ogImageId: dto.ogImageId === undefined ? current?.ogImageId ?? post.ogImageId : dto.ogImageId || null,
      noindex: dto.noindex === undefined ? current?.noindex ?? post.noindex : dto.noindex,
    };
    if (!state.slug && state.title.trim()) state.slug = slugify(state.title);

    await this.prisma.$transaction(async (tx) => {
      const draft = await tx.postWorkingDraft.upsert({
        where: { postId: id },
        create: { postId: id, ...state, updatedById: userId },
        update: { ...state, updatedById: userId },
      });
      await tx.postWorkingDraft.update({
        where: { id: draft.id },
        data: { categories: { set: categoryIds.map((id) => ({ id })) } },
      });
      if (dto.galleryIds !== undefined) {
        await tx.postWorkingDraftMedia.deleteMany({ where: { draftId: draft.id } });
        if (dto.galleryIds.length) {
          await tx.postWorkingDraftMedia.createMany({
            data: dto.galleryIds.map((mediaId, index) => ({
              draftId: draft.id,
              mediaId,
              order: index,
            })),
          });
        }
      }
      // Tanggal perubahan CMS mengikuti draf kerja agar artikel yang sedang
      // diperbarui ikut naik di daftar, tanpa mengubah versi publiknya.
      await tx.post.update({ where: { id }, data: { updatedAt: draft.updatedAt } });
    });

    return this.findOne(id);
  }

  async publishWorkingDraft(id: string, userId: string) {
    const [post, draft] = await Promise.all([
      this.prisma.post.findUnique({ where: { id } }),
      this.prisma.postWorkingDraft.findUnique({
        where: { postId: id },
        include: {
          categories: { orderBy: { order: 'asc' }, select: { id: true, name: true, slug: true } },
          gallery: { orderBy: { order: 'asc' } },
        },
      }),
    ]);
    if (!post || post.deletedAt) throw new NotFoundException('Artikel tidak ditemukan');
    if (!draft) throw new BadRequestException('Draf kerja artikel tidak ditemukan');
    if (draft.title.trim().length < 5) {
      throw new BadRequestException('Judul artikel minimal 5 karakter');
    }
    if (draft.content.trim().length < 10) {
      throw new BadRequestException('Isi artikel terlalu pendek untuk diterbitkan');
    }
    const slug = await this.generateUniqueSlug(draft.slug || draft.title, id);
    if (
      post.status === PostStatus.PUBLISHED ||
      (post.title !== 'Artikel baru' && (post.title.trim() || post.content.trim()))
    ) {
      await this.revisions.snapshot(id, userId);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.post.update({
        where: { id },
        data: {
          title: draft.title.trim(),
          slug,
          excerpt: draft.excerpt,
          content: cleanHtml(draft.content),
          metaTitle: draft.metaTitle,
          metaDescription: draft.metaDescription,
          categories: { set: draft.categories.map(({ id: categoryId }) => ({ id: categoryId })) },
          featuredImageId: draft.featuredImageId,
          featuredImageFocalX: draft.featuredImageFocalX,
          featuredImageFocalY: draft.featuredImageFocalY,
          ogImageId: draft.ogImageId,
          noindex: draft.noindex,
          status: PostStatus.PUBLISHED,
          // publishedAt adalah tanggal terbit pertama dan dipertahankan saat
          // artikel yang pernah terbit dipublikasikan ulang.
          publishedAt: post.publishedAt ?? new Date(),
        },
      });
      await tx.postMedia.deleteMany({ where: { postId: id } });
      if (draft.gallery.length) {
        await tx.postMedia.createMany({
          data: draft.gallery.map((item, index) => ({
            postId: id,
            mediaId: item.mediaId,
            order: index,
          })),
        });
      }
      // Artikel yang sudah tayang berganti alamat: alihkan alamat lama secara permanen.
      if (post.status === PostStatus.PUBLISHED && post.slug !== slug) {
        await this.redirects.recordMove(`/artikel/${post.slug}`, `/artikel/${slug}`, tx);
      }
      await tx.postWorkingDraft.delete({ where: { postId: id } });
    });

    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: 'Post',
      entityId: id,
      summary: `Menerbitkan artikel: ${draft.title}`,
      userId,
    });
    return this.findOne(id);
  }

  async scheduleWorkingDraft(id: string, scheduledAt: string, userId: string) {
    const date = new Date(scheduledAt);
    if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
      throw new BadRequestException('Waktu terbit harus berada di masa depan');
    }
    const post = await this.prisma.post.findUnique({ where: { id } });
    if (!post || post.deletedAt) throw new NotFoundException('Artikel tidak ditemukan');
    const draft = await this.prisma.postWorkingDraft.findUnique({ where: { postId: id } });
    if (!draft) throw new BadRequestException('Simpan draf sebelum menjadwalkan terbit');
    if (draft.title.trim().length < 5 || draft.content.trim().length < 10) {
      throw new BadRequestException('Lengkapi judul dan isi artikel sebelum menjadwalkan');
    }
    const updatedDraft = await this.prisma.postWorkingDraft.update({
      where: { postId: id },
      data: { scheduledAt: date, updatedById: userId },
    });
    await this.prisma.post.update({ where: { id }, data: { updatedAt: updatedDraft.updatedAt } });
    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: 'Post',
      entityId: id,
      summary: `Menjadwalkan artikel untuk ${date.toISOString()}`,
      userId,
    });
    return this.findOne(id);
  }

  async cancelWorkingDraftSchedule(id: string, userId: string) {
    const draft = await this.prisma.postWorkingDraft.findUnique({ where: { postId: id } });
    if (!draft) throw new NotFoundException('Draf kerja artikel tidak ditemukan');
    const updatedDraft = await this.prisma.postWorkingDraft.update({
      where: { postId: id },
      data: { scheduledAt: null, updatedById: userId },
    });
    await this.prisma.post.update({ where: { id: draft.postId }, data: { updatedAt: updatedDraft.updatedAt } });
    return this.findOne(id);
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async publishScheduledDrafts() {
    const now = new Date();
    const due = await this.prisma.postWorkingDraft.findMany({
      where: { scheduledAt: { lte: now }, post: { deletedAt: null } },
      select: { postId: true, post: { select: { authorId: true } } },
      take: 50,
    });
    for (const item of due) {
      try {
        await this.publishWorkingDraft(item.postId, item.post.authorId);
      } catch (error) {
        // Satu artikel yang gagal tidak boleh menghentikan penerbitan jadwal lain.
        console.error(`Gagal menerbitkan artikel terjadwal ${item.postId}`, error);
      }
    }
  }

  async bulkAction(dto: BulkPostActionDto, userId: string) {
    if (!dto.ids.length || dto.ids.length > 100) {
      throw new BadRequestException('Pilih 1 sampai 100 artikel');
    }
    const ids = [...new Set(dto.ids)];
    let updated = 0;
    for (const id of ids) {
      if (dto.action === 'PUBLISH') {
        const draft = await this.prisma.postWorkingDraft.findUnique({ where: { postId: id } });
        if (!draft) continue;
        await this.publishWorkingDraft(id, userId);
        updated += 1;
      } else if (dto.action === 'TRASH') {
        await this.remove(id, userId, Role.EDITOR);
        updated += 1;
      } else if (dto.action === 'RESTORE') {
        await this.restore(id, userId);
        updated += 1;
      } else {
        throw new BadRequestException('Aksi massal tidak dikenal');
      }
    }
    return { updated };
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
    const categoryIds = this.resolveCategoryIds(dto, []);
    await this.assertCategoriesExist(categoryIds);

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
        noindex: dto.noindex ?? false,
        categories: categoryIds.length
          ? { connect: categoryIds.map((id) => ({ id })) }
          : undefined,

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
        categories: { orderBy: { order: 'asc' }, select: { id: true, name: true, slug: true } },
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
    return withCategoryResponse(post);
  }

  async update(id: string, dto: UpdatePostDto, userId: string, userRole: Role) {
    const { status, ...draftFields } = dto;
    await this.saveWorkingDraft(id, draftFields, userId);
    // Legacy clients that still use PATCH keep the published snapshot live
    // until they explicitly submit PUBLISHED.
    if (status === PostStatus.PUBLISHED) {
      return this.publishWorkingDraft(id, userId);
    }
    void userRole;
    return this.findOne(id);
  }

  async remove(id: string, userId: string, userRole: Role) {
    const post = await this.prisma.post.findUnique({ where: { id } });

    if (!post || post.deletedAt) {
      throw new NotFoundException('Artikel tidak ditemukan');
    }

    void userRole;

    await this.prisma.post.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById: userId },
    });
    await this.prisma.postWorkingDraft.updateMany({
      where: { postId: id },
      data: { scheduledAt: null },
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

    void userRole;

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
        categories: { orderBy: { order: 'asc' }, select: { id: true, name: true, slug: true } },
        gallery: {
          orderBy: { order: 'asc' },
          include: { media: true },
        },
        workingDraft: {
          include: {
            featuredImage: true,
            ogImage: true,
            categories: { orderBy: { order: 'asc' }, select: { id: true, name: true, slug: true } },
            gallery: {
              orderBy: { order: 'asc' },
              include: { media: true },
            },
          },
        },
      },
    });

    if (!post || post.deletedAt) {
      throw new NotFoundException('Tautan pratinjau tidak berlaku');
    }

    if (!post.workingDraft) return withPostCategoryResponse(withoutPreviewToken(post));
    const { previewToken: _previewToken, ...publicPost } = post;
    return withPostCategoryResponse({
      ...publicPost,
      ...post.workingDraft,
      id: post.id,
      status: post.status,
      author: post.author,
      publishedAt: post.publishedAt,
      createdAt: post.createdAt,
      updatedAt: post.workingDraft.updatedAt,
      workingDraft: post.workingDraft,
    });
  }

  // search artikel web
  async searchPublished(params: {
    q?: string;
    categorySlug?: string;
    page?: number;
    limit?: number;
    firstPageSize?: number;
  }) {
    const page = params.page ?? 1;
    const limit = params.limit ?? 9;
    const firstPageSize = Math.max(
      1,
      Math.min(params.firstPageSize ?? limit, limit),
    );
    const hasShortFirstPage = firstPageSize < limit;
    const pageLimit = hasShortFirstPage && page === 1 ? firstPageSize : limit;
    const skip = hasShortFirstPage
      ? page === 1
        ? 0
        : firstPageSize + (page - 2) * limit
      : (page - 1) * limit;

    const q = params.q?.trim();

    const where: Prisma.PostWhereInput = {
      status: PostStatus.PUBLISHED,
      deletedAt: null,
      ...(params.categorySlug
        ? {
            categories: { some: { slug: params.categorySlug } },
            ...(params.categorySlug === AWARDS_CATEGORY_SLUG
              ? {}
              : { NOT: { categories: { some: { slug: AWARDS_CATEGORY_SLUG } } } }),
          }
        : { NOT: { categories: { some: { slug: AWARDS_CATEGORY_SLUG } } } }),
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
        take: pageLimit,
        orderBy: { publishedAt: 'desc' },
        include: {
          author: { select: { id: true, name: true } },
          featuredImage: true,
          ogImage: true,
          gallery: {
            orderBy: { order: 'asc' },
            include: { media: true },
          },
          categories: { orderBy: { order: 'asc' }, select: { id: true, name: true, slug: true } },
        },
      }),
      this.prisma.post.count({ where }),
    ]);
    let totalPages = Math.ceil(total / limit);
    if (hasShortFirstPage) {
      totalPages =
        total === 0
          ? 0
          : 1 + Math.ceil(Math.max(0, total - firstPageSize) / limit);
    }

    return {
      data: data.map((post) => withCategoryResponse(withoutPreviewToken(post))),
      meta: {
        page,
        limit: pageLimit,
        total,
        totalPages,
      },
    };
  }

  async findRelated(postId: string, limit = 3) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      select: {
        deletedAt: true,
        categories: { select: { id: true, slug: true } },
      },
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
      categories: { orderBy: { order: 'asc' as const }, select: { id: true, name: true, slug: true } },
    };

    const isAwardPost = post.categories.some((category) => category.slug === AWARDS_CATEGORY_SLUG);
    const categoryIds = (isAwardPost
      ? post.categories.filter((category) => category.slug === AWARDS_CATEGORY_SLUG)
      : post.categories
    ).map((category) => category.id);
    const sekategori = categoryIds.length
      ? await this.prisma.post.findMany({
          where: {
            status: PostStatus.PUBLISHED,
            deletedAt: null,
            categories: { some: { id: { in: categoryIds } } },
            ...(!isAwardPost
              ? { NOT: { categories: { some: { slug: AWARDS_CATEGORY_SLUG } } } }
              : {}),
            id: { not: postId },
          },
          orderBy: { publishedAt: 'desc' },
          take: limit,
          include,
        })
      : [];

    if (sekategori.length >= limit) return sekategori.map((post) => withCategoryResponse(withoutPreviewToken(post)));

    const pelengkapWhere: Prisma.PostWhereInput = {
      status: PostStatus.PUBLISHED,
      deletedAt: null,
      id: {
        not: postId,
        notIn: sekategori.map((item) => item.id),
      },
    };
    if (!isAwardPost) {
      pelengkapWhere.NOT = { categories: { some: { slug: AWARDS_CATEGORY_SLUG } } };
    }

    const pelengkap = await this.prisma.post.findMany({
      where: pelengkapWhere,
      orderBy: { publishedAt: 'desc' },
      take: limit - sekategori.length,
      include,
    });
    return [...sekategori, ...pelengkap].map((post) => withCategoryResponse(withoutPreviewToken(post)));
  }

  async findTrash(page = 1, limit = 20, search?: string, categoryId?: string) {
    const q = search?.trim();
    const categoryCondition: Prisma.PostWhereInput = categoryId
      ? {
          OR: [
            { workingDraft: { is: { categories: { some: { id: categoryId } } } } },
            { AND: [{ categories: { some: { id: categoryId } } }, { workingDraft: { is: null } }] },
          ],
        }
      : {};
    const where: Prisma.PostWhereInput = {
      deletedAt: { not: null },
      ...categoryCondition,
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { slug: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [data, total] = await Promise.all([
      this.prisma.post.findMany({
        where,
        orderBy: { deletedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: POST_EDITOR_INCLUDE,
      }),
      this.prisma.post.count({ where }),
    ]);
    return {
      data: data.map(withPostCategoryResponse),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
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

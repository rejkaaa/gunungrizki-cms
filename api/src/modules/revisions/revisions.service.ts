import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

const MAX_REVISIONS = 20;

@Injectable()
export class RevisionsService {
  constructor(private prisma: PrismaService) {}

  /** Dipanggil dari PostsService sebelum artikel diubah. */
  async snapshot(postId: string, editedById: string) {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      include: {
        categories: { orderBy: { order: 'asc' }, select: { id: true, name: true, slug: true } },
        gallery: { orderBy: { order: 'asc' } },
      },
    });

    if (!post) return;

    const last = await this.prisma.postRevision.findFirst({
      where: { postId },
      orderBy: { createdAt: 'desc' },
    });

    // Jangan simpan kalau isinya sama persis dengan revisi terakhir
    const snapshot = {
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      content: post.content,
      metaTitle: post.metaTitle,
      metaDescription: post.metaDescription,
      categoryIds: post.categories.map((category) => category.id).sort(),
      featuredImageId: post.featuredImageId,
      featuredImageFocalX: post.featuredImageFocalX,
      featuredImageFocalY: post.featuredImageFocalY,
      ogImageId: post.ogImageId,
      galleryIds: post.gallery.map((item) => item.mediaId),
    };

    if (
      last &&
      last.snapshot &&
      JSON.stringify(last.snapshot) === JSON.stringify(snapshot)
    ) {
      return;
    }

    await this.prisma.postRevision.create({
      data: {
        postId,
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        content: post.content,
        snapshot: snapshot as Prisma.InputJsonValue,
        editedById,
      },
    });

    await this.prune(postId);
  }

  /** Sisakan hanya MAX_REVISIONS revisi terbaru. */
  private async prune(postId: string) {
    const total = await this.prisma.postRevision.count({ where: { postId } });

    if (total <= MAX_REVISIONS) return;

    const usang = await this.prisma.postRevision.findMany({
      where: { postId },
      orderBy: { createdAt: 'desc' },
      skip: MAX_REVISIONS,
      select: { id: true },
    });

    await this.prisma.postRevision.deleteMany({
      where: { id: { in: usang.map((r) => r.id) } },
    });
  }

  async findByPost(postId: string) {
    const post = await this.prisma.post.findUnique({ where: { id: postId } });

    if (!post) {
      throw new NotFoundException('Artikel tidak ditemukan');
    }

    return this.prisma.postRevision.findMany({
      where: { postId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        createdAt: true,
        editedBy: { select: { id: true, name: true } },
      },
    });
  }

  async findOne(id: string) {
    const revision = await this.prisma.postRevision.findUnique({
      where: { id },
      include: { editedBy: { select: { id: true, name: true } } },
    });

    if (!revision) {
      throw new NotFoundException('Revisi tidak ditemukan');
    }

    return revision;
  }

  async restore(revisionId: string, userId: string, userRole: Role) {
    const revision = await this.prisma.postRevision.findUnique({
      where: { id: revisionId },
      include: {
        post: {
          include: {
            categories: { orderBy: { order: 'asc' }, select: { id: true, name: true, slug: true } },
            gallery: { orderBy: { order: 'asc' } },
          },
        },
      },
    });

    if (!revision) {
      throw new NotFoundException('Revisi tidak ditemukan');
    }

    // Restore selalu masuk ke draf kerja; versi publik tetap tayang sampai
    // editor menekan Terbitkan.
    const activeDraft = await this.prisma.postWorkingDraft.findUnique({
      where: { postId: revision.postId },
      include: {
        categories: { orderBy: { order: 'asc' }, select: { id: true, name: true, slug: true } },
        gallery: { orderBy: { order: 'asc' } },
      },
    });
    if (activeDraft) {
      const state = {
        title: activeDraft.title,
        slug: activeDraft.slug,
        excerpt: activeDraft.excerpt,
        content: activeDraft.content,
        metaTitle: activeDraft.metaTitle,
        metaDescription: activeDraft.metaDescription,
        categoryIds: activeDraft.categories.map((category) => category.id).sort(),
        featuredImageId: activeDraft.featuredImageId,
        featuredImageFocalX: activeDraft.featuredImageFocalX,
        featuredImageFocalY: activeDraft.featuredImageFocalY,
        ogImageId: activeDraft.ogImageId,
        galleryIds: activeDraft.gallery.map((item) => item.mediaId),
      };
      await this.prisma.postRevision.create({
        data: {
          postId: revision.postId,
          title: state.title,
          slug: state.slug,
          excerpt: state.excerpt,
          content: state.content,
          snapshot: state as Prisma.InputJsonValue,
          editedById: userId,
        },
      });
    } else {
      await this.snapshot(revision.postId, userId);
    }
    void userRole;
    const data = (revision.snapshot ?? {}) as unknown as {
      title?: string;
      slug?: string;
      excerpt?: string | null;
      content?: string;
      metaTitle?: string | null;
      metaDescription?: string | null;
      categoryIds?: string[];
      categoryId?: string | null;
      featuredImageId?: string | null;
      featuredImageFocalX?: number;
      featuredImageFocalY?: number;
      ogImageId?: string | null;
      galleryIds?: string[];
    };
    const hasFullSnapshot = revision.snapshot !== null;
    const draftData = {
      title: data.title ?? revision.title,
      slug: data.slug ?? revision.slug,
      excerpt: data.excerpt ?? revision.excerpt,
      content: data.content ?? revision.content,
      metaTitle: hasFullSnapshot ? data.metaTitle ?? null : revision.post.metaTitle,
      metaDescription: hasFullSnapshot ? data.metaDescription ?? null : revision.post.metaDescription,
      featuredImageId: hasFullSnapshot ? data.featuredImageId ?? null : revision.post.featuredImageId,
      featuredImageFocalX: hasFullSnapshot ? data.featuredImageFocalX ?? 50 : 50,
      featuredImageFocalY: hasFullSnapshot ? data.featuredImageFocalY ?? 50 : 50,
      ogImageId: hasFullSnapshot ? data.ogImageId ?? null : revision.post.ogImageId,
      // noindex tidak ikut riwayat revisi; pertahankan pilihan yang sedang berlaku.
      noindex: activeDraft?.noindex ?? revision.post.noindex,
      updatedById: userId,
    };

    const draft = await this.prisma.postWorkingDraft.upsert({
      where: { postId: revision.postId },
      create: { postId: revision.postId, ...draftData },
      update: draftData,
    });
    const requestedCategoryIds = data.categoryIds
      ?? (Object.prototype.hasOwnProperty.call(data, 'categoryId')
        ? (data.categoryId ? [data.categoryId] : [])
        : revision.post.categories.map((category) => category.id));
    const existingCategories = requestedCategoryIds.length
      ? await this.prisma.category.findMany({
          where: { id: { in: [...new Set(requestedCategoryIds)] } },
          select: { id: true },
        })
      : [];
    const categoryIds = existingCategories.map((category) => category.id);
    await this.prisma.postWorkingDraft.update({
      where: { id: draft.id },
      data: { categories: { set: [...new Set(categoryIds)].map((id) => ({ id })) } },
    });
    await this.prisma.postWorkingDraftMedia.deleteMany({
      where: { draftId: draft.id },
    });
    const galleryIds = hasFullSnapshot
      ? data.galleryIds ?? []
      : revision.post.gallery.map((item) => item.mediaId);
    if (galleryIds.length) {
      await this.prisma.postWorkingDraftMedia.createMany({
        data: galleryIds.map((mediaId, order) => ({
          draftId: draft.id,
          mediaId,
          order,
        })),
      });
    }

    return this.prisma.post.findUnique({
      where: { id: revision.postId },
      include: {
        author: { select: { id: true, name: true } },
        featuredImage: true,
        ogImage: true,
        categories: { orderBy: { order: 'asc' }, select: { id: true, name: true, slug: true } },
        gallery: { orderBy: { order: 'asc' }, include: { media: true } },
        workingDraft: {
          include: {
            updatedBy: { select: { id: true, name: true } },
            featuredImage: true,
            ogImage: true,
            categories: { orderBy: { order: 'asc' }, select: { id: true, name: true, slug: true } },
            gallery: { orderBy: { order: 'asc' }, include: { media: true } },
          },
        },
      },
    });
  }
}

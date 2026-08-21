import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

const MAX_REVISIONS = 20;

@Injectable()
export class RevisionsService {
  constructor(private prisma: PrismaService) {}

  /** Dipanggil dari PostsService sebelum artikel diubah. */
  async snapshot(postId: string, editedById: string) {
    const post = await this.prisma.post.findUnique({ where: { id: postId } });

    if (!post) return;

    const last = await this.prisma.postRevision.findFirst({
      where: { postId },
      orderBy: { createdAt: 'desc' },
    });

    // Jangan simpan kalau isinya sama persis dengan revisi terakhir
    if (
      last &&
      last.title === post.title &&
      last.content === post.content &&
      last.excerpt === post.excerpt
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
      include: { post: true },
    });

    if (!revision) {
      throw new NotFoundException('Revisi tidak ditemukan');
    }

    if (userRole !== Role.ADMIN && revision.post.authorId !== userId) {
      throw new ForbiddenException(
        'Anda hanya bisa memulihkan artikel sendiri',
      );
    }

    // Simpan keadaan sekarang dulu, agar pemulihan juga bisa dibatalkan
    await this.snapshot(revision.postId, userId);

    return this.prisma.post.update({
      where: { id: revision.postId },
      data: {
        title: revision.title,
        excerpt: revision.excerpt,
        content: revision.content,
      },
      include: {
        author: { select: { id: true, name: true } },
        featuredImage: true,
      },
    });
  }
}

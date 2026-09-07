import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PostStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import { slugify } from '../../common/utils/slug.util';
import { cleanHtml } from '../../common/utils/sanitize.util';
import { AuditAction } from '@prisma/client';
import { AuditService } from '../audit/audit.service';

const RINGKAS = {
  id: true,
  title: true,
  slug: true,
  status: true,
  order: true,
  parentId: true,
  updatedAt: true,
};

@Injectable()
export class PagesService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  private async generateUniqueSlug(title: string, ignoreId?: string) {
    const base = slugify(title);

    if (!base) {
      throw new BadRequestException('Judul tidak bisa dijadikan slug');
    }

    let slug = base;
    let counter = 1;

    while (true) {
      const existing = await this.prisma.page.findUnique({ where: { slug } });

      if (!existing || existing.id === ignoreId) break;

      counter += 1;
      slug = `${base}-${counter}`;
    }

    return slug;
  }

  /** Induk harus ada, berstatus tingkat atas, dan bukan dirinya sendiri. */
  private async validateParent(parentId: string, selfId?: string) {
    if (selfId && parentId === selfId) {
      throw new BadRequestException(
        'Halaman tidak bisa menjadi induk bagi dirinya sendiri',
      );
    }

    const parent = await this.prisma.page.findUnique({
      where: { id: parentId },
    });

    if (!parent || parent.deletedAt) {
      throw new BadRequestException('Halaman induk tidak ditemukan');
    }

    if (parent.parentId) {
      throw new BadRequestException('Hierarki halaman dibatasi dua tingkat');
    }

    if (selfId) {
      const punyaAnak = await this.prisma.page.count({
        where: { parentId: selfId, deletedAt: null },
      });

      if (punyaAnak > 0) {
        throw new BadRequestException(
          'Halaman ini punya sub-halaman, jadi tidak bisa dijadikan sub-halaman',
        );
      }
    }
  }

  async create(dto: CreatePageDto, userId: string) {
    if (dto.parentId) {
      await this.validateParent(dto.parentId);
    }

    const slug = await this.generateUniqueSlug(dto.slug || dto.title);

    const page = await this.prisma.page.create({
      data: {
        title: dto.title,
        slug,
        content: cleanHtml(dto.content),
        status: dto.status ?? PostStatus.DRAFT,
        order: dto.order ?? 0,
        parentId: dto.parentId ?? null,
        featuredImageId: dto.featuredImageId ?? null,
        metaTitle: dto.metaTitle,
        metaDescription: dto.metaDescription,
        authorId: userId,
      },
    });
    await this.audit.catat({
      action: AuditAction.CREATE,
      entity: 'Page',
      entityId: page.id,
      summary: `Membuat halaman: ${page.title}`,
      userId,
    });

    return page;
  }

  /** Daftar bertingkat untuk panel admin. */
  async findTree() {
    const semua = await this.prisma.page.findMany({
      where: { deletedAt: null },
      orderBy: [{ order: 'asc' }, { title: 'asc' }],
      select: RINGKAS,
    });

    const induk = semua.filter((p) => !p.parentId);

    return induk.map((p) => ({
      ...p,
      children: semua.filter((c) => c.parentId === p.id),
    }));
  }

  /** Hanya halaman terbit, untuk navigasi situs publik. */
  async findPublishedTree() {
    const semua = await this.prisma.page.findMany({
      where: { status: PostStatus.PUBLISHED, deletedAt: null },
      orderBy: [{ order: 'asc' }, { title: 'asc' }],
      select: RINGKAS,
    });

    const induk = semua.filter((p) => !p.parentId);

    return induk.map((p) => ({
      ...p,
      children: semua.filter((c) => c.parentId === p.id),
    }));
  }

  async findOne(id: string) {
    const page = await this.prisma.page.findUnique({
      where: { id },
      include: {
        featuredImage: true,
        parent: { select: { id: true, title: true, slug: true } },
      },
    });

    if (!page || page.deletedAt) {
      throw new NotFoundException('Halaman tidak ditemukan');
    }

    return page;
  }

  async findBySlug(slug: string) {
    const page = await this.prisma.page.findUnique({
      where: { slug },
      include: {
        featuredImage: true,
        parent: { select: { id: true, title: true, slug: true } },
        children: {
          where: {
            status: PostStatus.PUBLISHED,
            deletedAt: null,
          },
          orderBy: { order: 'asc' },
          select: { id: true, title: true, slug: true },
        },
      },
    });

    if (
      !page ||
      page.deletedAt ||
      page.status !== PostStatus.PUBLISHED
    ) {
      throw new NotFoundException('Halaman tidak ditemukan');
    }

    return page;
  }

  async update(id: string, dto: UpdatePageDto, userId: string) {
    const page = await this.prisma.page.findUnique({ where: { id } });

    if (!page || page.deletedAt) {
      throw new NotFoundException('Halaman tidak ditemukan');
    }

    if (dto.parentId) {
      await this.validateParent(dto.parentId, id);
    }

    const data: any = {};

    if (dto.title) data.title = dto.title;

    const slugSource = dto.slug || dto.title;

    if (slugSource && (dto.slug || dto.title !== page.title)) {
      data.slug = await this.generateUniqueSlug(slugSource, id);
    }

    if (dto.content) data.content = cleanHtml(dto.content);
    if (dto.status) data.status = dto.status;
    if (dto.order !== undefined) data.order = dto.order;
    if (dto.parentId !== undefined) data.parentId = dto.parentId || null;
    if (dto.featuredImageId !== undefined) {
      data.featuredImageId = dto.featuredImageId || null;
    }
    if (dto.metaTitle !== undefined) data.metaTitle = dto.metaTitle;
    if (dto.metaDescription !== undefined) {
      data.metaDescription = dto.metaDescription;
    }

    const hasil = await this.prisma.page.update({ where: { id }, data });

    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: 'Page',
      entityId: id,
      summary: `Mengubah halaman: ${hasil.title}`,
      userId,
    });

    return hasil;
  }

  async remove(id: string, userId: string) {
    const page = await this.prisma.page.findUnique({
      where: { id },
      include: { _count: { select: { children: true } } },
    });

    if (!page) {
      throw new NotFoundException('Halaman tidak ditemukan');
    }

    await this.prisma.page.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById: userId },
    });
    await this.audit.catat({
      action: AuditAction.DELETE,
      entity: 'Page',
      entityId: id,
      summary:
        page._count.children > 0
        ? `Memindahkan halaman ke tempat sampah: ${page.title} (${page._count.children} sub-halaman naik ke tingkat atas)`
        : `Memindahkan halaman ke tempat sampah: ${page.title}`,
      userId,
    });

    return {
      message:
        page._count.children > 0
          ? `Halaman dipindahkan ke tempat sampah. ${page._count.children} sub-halaman kini menjadi halaman tingkat atas.`
          : 'Halaman dipindahkan ke tempat sampah',
    };
  }

  async findTrash() {
    return this.prisma.page.findMany({
      where: { deletedAt: { not: null } },
      orderBy: { deletedAt: 'desc' },
      select: {
        id: true,
        title: true,
        slug: true,
        deletedAt: true,
        deletedById: true,
        updatedAt: true,
      },
    });
  }

  async restore(id: string, userId: string) {
    const page = await this.prisma.page.findUnique({ where: { id } });

    if (!page || !page.deletedAt) {
      throw new NotFoundException('Halaman tidak ada di tempat sampah');
    }

    await this.prisma.page.update({
      where: { id },
      data: { deletedAt: null, deletedById: null },
    });

    await this.audit.catat({
      action: AuditAction.RESTORE,
      entity: 'Page',
      entityId: id,
      summary: `Memulihkan halaman: ${page.title}`,
      userId,
    });

    return { message: 'Halaman dipulihkan' };
  }

  async hapusPermanen(id: string, userId: string) {
    const page = await this.prisma.page.findUnique({ where: { id } });

    if (!page || !page.deletedAt) {
      throw new NotFoundException('Halaman tidak ada di tempat sampah');
    }

    await this.prisma.page.delete({ where: { id } });

    await this.audit.catat({
      action: AuditAction.DELETE,
      entity: 'Page',
      entityId: id,
      summary: `Menghapus permanen halaman: ${page.title}`,
      userId,
    });

    return { message: 'Halaman dihapus permanen' };
  }
}

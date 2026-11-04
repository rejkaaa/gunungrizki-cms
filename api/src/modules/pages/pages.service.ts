import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AuditAction,
  HeaderMenuPosition,
  PostStatus,
  Prisma,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import { slugify } from '../../common/utils/slug.util';
import { cleanHtml } from '../../common/utils/sanitize.util';
import { AuditService } from '../audit/audit.service';
import { PageLayoutData, sanitizePageLayout } from './page-layout.util';
import { SaveStaticMenuLinkDto } from './dto/save-static-menu-link.dto';
import {
  getStaticMenuLinkCatalog,
  getStaticMenuLinkDefinition,
  StaticMenuLinkKey,
} from './static-menu-links';

const RINGKAS = {
  id: true,
  title: true,
  slug: true,
  status: true,
  isMenuGroup: true,
  headerPosition: true,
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
    const isMenuGroup = dto.isMenuGroup === true;
    const headerPosition = isMenuGroup
      ? dto.headerPosition ?? HeaderMenuPosition.AFTER_PROFILE
      : null;

    if (isMenuGroup && dto.parentId) {
      throw new BadRequestException('Grup menu harus berada di tingkat atas');
    }
    if (
      isMenuGroup &&
      (dto.content?.trim() || dto.layoutData || dto.slug || dto.featuredImageId ||
        dto.metaTitle || dto.metaDescription)
    ) {
      throw new BadRequestException(
        'Grup menu hanya memiliki judul dan pengaturan navigasi',
      );
    }
    if (!isMenuGroup && dto.headerPosition !== undefined) {
      throw new BadRequestException(
        'Posisi header hanya dapat diatur pada grup menu',
      );
    }

    if (
      !isMenuGroup &&
      dto.layoutData === undefined &&
      !dto.content?.trim()
    ) {
      throw new BadRequestException(
        'Isi halaman atau layout builder wajib diisi',
      );
    }
    if (dto.parentId) {
      await this.validateParent(dto.parentId);
    }

    const layoutData = dto.layoutData
      ? sanitizePageLayout(dto.layoutData)
      : undefined;
    if (layoutData) await this.validateLayoutMedia(layoutData);

    const slug = isMenuGroup
      ? null
      : await this.generateUniqueSlug(dto.slug || dto.title);

    const page = await this.prisma.page.create({
      data: {
        title: dto.title,
        slug,
        content: cleanHtml(dto.content ?? ''),
        isMenuGroup,
        headerPosition,
        ...(layoutData
          ? { layoutData: layoutData as Prisma.InputJsonValue }
          : {}),
        status: dto.status ?? PostStatus.DRAFT,
        order: dto.order ?? (isMenuGroup ? 150 : 0),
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
      summary: `${isMenuGroup ? 'Membuat grup menu' : 'Membuat halaman'}: ${page.title}`,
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

    const groupIds = induk.filter((page) => page.isMenuGroup).map((page) => page.id);
    const staticLinks = groupIds.length
      ? await this.prisma.pageStaticMenuLink.findMany({
          where: { groupId: { in: groupIds } },
          orderBy: [{ order: 'asc' }, { key: 'asc' }],
        })
      : [];

    return induk.map((page) => ({
      ...page,
      children: semua.filter((child) => child.parentId === page.id),
      staticLinks: staticLinks
        .filter((link) => link.groupId === page.id)
        .map((link) => this.toStaticMenuLinkSummary(link)),
    }));
  }

  /** Hanya halaman terbit, untuk navigasi situs publik. */
  async findPublishedTree() {
    const semua = await this.prisma.page.findMany({
      where: { status: PostStatus.PUBLISHED, deletedAt: null },
      orderBy: [{ order: 'asc' }, { title: 'asc' }],
      select: RINGKAS,
    });

    const publishedIds = new Set(semua.map((page) => page.id));
    const induk = semua.filter(
      (page) => !page.parentId || !publishedIds.has(page.parentId),
    );

    return induk.map((p) => ({
      ...p,
      children: semua.filter((c) => c.parentId === p.id),
    }));
  }

  async findPublishedNavigation() {
    const pages = await this.findPublishedTree();
    const publishedGroups = pages.filter((page) => page.isMenuGroup);
    const groupIds = publishedGroups.map((page) => page.id);
    const [publishedLinks, assignedLinks] = await Promise.all([
      groupIds.length
        ? this.prisma.pageStaticMenuLink.findMany({
            where: { groupId: { in: groupIds } },
            orderBy: [{ order: 'asc' }, { key: 'asc' }],
          })
        : Promise.resolve([]),
      this.prisma.pageStaticMenuLink.findMany({
        where: { group: { isMenuGroup: true, deletedAt: null } },
        select: { key: true },
      }),
    ]);

    return {
      pages: pages.map((page) => ({
        ...page,
        staticLinks: publishedLinks
          .filter((link) => link.groupId === page.id)
          .map((link) => this.toStaticMenuLinkSummary(link)),
      })),
      staticLinksCatalog: getStaticMenuLinkCatalog(),
      assignedStaticLinkKeys: assignedLinks.map((link) => link.key),
    };
  }

  private toStaticMenuLinkSummary(link: {
    id: string;
    key: StaticMenuLinkKey;
    label: string | null;
    order: number;
  }) {
    const definition = getStaticMenuLinkDefinition(link.key);
    return {
      id: link.id,
      key: link.key,
      label: link.label ?? definition.defaultLabel,
      customLabel: link.label,
      defaultLabel: definition.defaultLabel,
      href: definition.href,
      originalLocation: definition.originalLocation,
      originalOrder: definition.originalOrder,
      order: link.order,
    };
  }

  getStaticMenuLinkCatalog() {
    return getStaticMenuLinkCatalog();
  }

  async saveStaticMenuLink(groupId: string, dto: SaveStaticMenuLinkDto, userId: string) {
    const group = await this.prisma.page.findUnique({ where: { id: groupId } });
    if (!group || group.deletedAt || !group.isMenuGroup || group.parentId) {
      throw new BadRequestException('Pilih grup menu yang masih aktif');
    }

    const existing = await this.prisma.pageStaticMenuLink.findUnique({
      where: { key: dto.key },
    });
    const label = this.normalizeStaticMenuLinkLabel(dto.key, dto.label);
    const link = existing
      ? await this.prisma.pageStaticMenuLink.update({
          where: { key: dto.key },
          data: {
            groupId,
            ...(dto.label !== undefined ? { label } : {}),
            ...(dto.order !== undefined ? { order: dto.order } : {}),
          },
        })
      : await this.prisma.pageStaticMenuLink.create({
          data: {
            key: dto.key,
            groupId,
            label,
            order: dto.order ?? 0,
          },
        });

    await this.audit.catat({
      action: existing ? AuditAction.UPDATE : AuditAction.CREATE,
      entity: 'PageStaticMenuLink',
      entityId: link.id,
      summary: `${existing
        ? existing.groupId === groupId
          ? 'Mengubah'
          : 'Memindahkan'
        : 'Menambahkan'} link statis ${dto.key} ke grup: ${group.title}`,
      userId,
    });

    return this.toStaticMenuLinkSummary(link);
  }

  private normalizeStaticMenuLinkLabel(
    key: StaticMenuLinkKey,
    label?: string | null,
  ) {
    const trimmed = label?.trim();
    return !trimmed || trimmed === getStaticMenuLinkDefinition(key).defaultLabel
      ? null
      : trimmed;
  }

  async removeStaticMenuLink(groupId: string, linkId: string, userId: string) {
    const link = await this.prisma.pageStaticMenuLink.findFirst({
      where: { id: linkId, groupId },
      include: { group: { select: { title: true } } },
    });
    if (!link) throw new NotFoundException('Link statis tidak ditemukan');

    await this.prisma.pageStaticMenuLink.delete({ where: { id: linkId } });
    await this.audit.catat({
      action: AuditAction.DELETE,
      entity: 'PageStaticMenuLink',
      entityId: link.id,
      summary: `Melepas link statis ${link.key} dari grup: ${link.group.title}`,
      userId,
    });

    return { message: 'Link statis kembali ke posisi dan label asal' };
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

    return this.withLayoutMedia(page);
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
      page.isMenuGroup ||
      page.deletedAt ||
      page.status !== PostStatus.PUBLISHED
    ) {
      throw new NotFoundException('Halaman tidak ditemukan');
    }

    return this.withLayoutMedia(page);
  }

  async update(id: string, dto: UpdatePageDto, userId: string) {
    const page = await this.prisma.page.findUnique({ where: { id } });

    if (!page || page.deletedAt) {
      throw new NotFoundException('Halaman tidak ditemukan');
    }

    if (dto.isMenuGroup !== undefined && dto.isMenuGroup !== page.isMenuGroup) {
      throw new BadRequestException(
        'Jenis halaman tidak dapat diubah setelah dibuat',
      );
    }

    if (page.isMenuGroup && dto.parentId) {
      throw new BadRequestException('Grup menu harus berada di tingkat atas');
    }
    if (!page.isMenuGroup && dto.headerPosition !== undefined) {
      throw new BadRequestException(
        'Posisi header hanya dapat diatur pada grup menu',
      );
    }
    if (page.isMenuGroup && (
      dto.slug !== undefined ||
      dto.content !== undefined ||
      dto.layoutData !== undefined ||
      dto.featuredImageId !== undefined ||
      dto.metaTitle !== undefined ||
      dto.metaDescription !== undefined
    )) {
      throw new BadRequestException(
        'Grup menu hanya memiliki judul dan pengaturan navigasi',
      );
    }
    if (dto.parentId) {
      await this.validateParent(dto.parentId, id);
    }

    const layoutData =
      dto.layoutData == null ? undefined : sanitizePageLayout(dto.layoutData);
    if (layoutData) await this.validateLayoutMedia(layoutData);

    const data: Prisma.PageUncheckedUpdateInput = {};

    if (dto.title) data.title = dto.title;

    const slugSource = page.isMenuGroup ? undefined : dto.slug || dto.title;

    if (slugSource && (dto.slug || dto.title !== page.title)) {
      data.slug = await this.generateUniqueSlug(slugSource, id);
    }

    if (typeof dto.content === 'string') data.content = cleanHtml(dto.content);
    if (layoutData) data.layoutData = layoutData as Prisma.InputJsonValue;
    if (dto.status) data.status = dto.status;
    if (dto.headerPosition !== undefined) {
      data.headerPosition = dto.headerPosition;
    }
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
      summary: `${hasil.isMenuGroup ? 'Mengubah grup menu' : 'Mengubah halaman'}: ${hasil.title}`,
      userId,
    });

    return this.withLayoutMedia(hasil);
  }

  private async validateLayoutMedia(layout: PageLayoutData) {
    const ids = new Set<string>();
    for (const section of layout.sections) {
      for (const block of section.blocks) {
        const mediaId = block.props.mediaId;
        if (typeof mediaId === 'string' && mediaId) ids.add(mediaId);
        const mediaIds = block.props.mediaIds;
        if (Array.isArray(mediaIds)) {
          mediaIds.forEach((id) => {
            if (typeof id === 'string' && id) ids.add(id);
          });
        }
      }
    }

    if (!ids.size) return;
    const found = await this.prisma.media.count({
      where: { id: { in: [...ids] } },
    });
    if (found !== ids.size) {
      throw new BadRequestException(
        'Satu atau lebih gambar builder tidak ditemukan',
      );
    }
  }

  private async withLayoutMedia<
    T extends { layoutData: Prisma.JsonValue | null },
  >(page: T) {
    if (!page.layoutData) return page;

    const layout = sanitizePageLayout(page.layoutData);
    const ids = new Set<string>();
    for (const section of layout.sections) {
      for (const block of section.blocks) {
        const mediaId = block.props.mediaId;
        if (typeof mediaId === 'string' && mediaId) ids.add(mediaId);
        const mediaIds = block.props.mediaIds;
        if (Array.isArray(mediaIds)) {
          mediaIds.forEach((id) => {
            if (typeof id === 'string' && id) ids.add(id);
          });
        }
      }
    }

    const media = ids.size
      ? await this.prisma.media.findMany({
          where: { id: { in: [...ids] } },
          select: {
            id: true,
            filename: true,
            storedName: true,
            alt: true,
            width: true,
            height: true,
          },
        })
      : [];
    const byId = new Map(media.map((item) => [item.id, item]));

    const enriched: PageLayoutData = {
      ...layout,
      sections: layout.sections.map((section) => ({
        ...section,
        blocks: section.blocks.map((block) => {
          const mediaId = block.props.mediaId;
          const mediaIds = block.props.mediaIds;
          return {
            ...block,
            props: {
              ...block.props,
              ...(typeof mediaId === 'string' && mediaId
                ? { media: byId.get(mediaId) ?? null }
                : {}),
              ...(Array.isArray(mediaIds)
                ? {
                    mediaItems: mediaIds
                      .map((itemId) => byId.get(String(itemId)))
                      .filter(Boolean),
                  }
                : {}),
            },
          };
        }),
      })),
    };

    return { ...page, layoutData: enriched };
  }

  async remove(id: string, userId: string) {
    const page = await this.prisma.page.findUnique({
      where: { id },
      include: { _count: { select: { children: true } } },
    });

    if (!page) {
      throw new NotFoundException('Halaman tidak ditemukan');
    }

    if (page.isMenuGroup) {
      const pageChildren = await this.prisma.page.count({
        where: { parentId: id },
      });
      const staticChildren = await this.prisma.pageStaticMenuLink.count({
        where: { groupId: id },
      });
      if (pageChildren > 0 || staticChildren > 0) {
        throw new BadRequestException(
          'Pindahkan semua sub-halaman dan link statis sebelum menghapus grup menu',
        );
      }

      await this.prisma.$transaction([
        this.prisma.page.updateMany({
          where: { parentId: id },
          data: { parentId: null },
        }),
        this.prisma.page.update({
          where: { id },
          data: { deletedAt: new Date(), deletedById: userId },
        }),
      ]);
      await this.audit.catat({
        action: AuditAction.DELETE,
        entity: 'Page',
        entityId: id,
        summary: `Memindahkan grup menu ke tempat sampah: ${page.title}`,
        userId,
      });

      return { message: 'Grup menu dipindahkan ke tempat sampah' };
    }

    if (page._count.children > 0) {
      await this.prisma.$transaction([
        this.prisma.page.updateMany({
          where: { parentId: id },
          data: { parentId: null },
        }),
        this.prisma.page.update({
          where: { id },
          data: { deletedAt: new Date(), deletedById: userId },
        }),
      ]);
    } else {
      await this.prisma.page.update({
        where: { id },
        data: { deletedAt: new Date(), deletedById: userId },
      });
    }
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

    if (page.isMenuGroup) {
      const [pageChildren, staticChildren] = await Promise.all([
        this.prisma.page.count({ where: { parentId: id } }),
        this.prisma.pageStaticMenuLink.count({ where: { groupId: id } }),
      ]);
      if (pageChildren > 0 || staticChildren > 0) {
        throw new BadRequestException(
          'Pindahkan semua halaman dan lepas semua link statis sebelum menghapus grup menu permanen',
        );
      }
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

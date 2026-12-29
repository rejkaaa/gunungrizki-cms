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
  ProductType,
} from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePageDto } from './dto/create-page.dto';
import { UpdatePageDto } from './dto/update-page.dto';
import { slugify } from '../../common/utils/slug.util';
import { RedirectsService } from '../redirects/redirects.service';
import { cleanHtml } from '../../common/utils/sanitize.util';
import { AuditService } from '../audit/audit.service';
import {
  HydratedPageBlockProps,
  HydratedPageBuilderBlock,
  HydratedPageLayoutData,
  PersistedPageLayoutData,
  collectExistingFormActions,
  sanitizePageLayout,
} from './page-layout.util';
import { SaveStaticMenuLinkDto } from './dto/save-static-menu-link.dto';
import { SaveExternalMenuLinkDto } from './dto/save-external-menu-link.dto';
import { ReorderMenuItemsDto } from './dto/reorder-menu-items.dto';
import {
  attachCompanyHistoryMedia,
  collectCompanyHistoryMediaIds,
} from './company-history.util';
import {
  attachVisionMissionMedia,
  collectVisionMissionMediaIds,
} from './vision-mission.util';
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
  noindex: true,
};

const PRODUCT_CATEGORY_LINK_TYPE = {
  PRODUCT_TABUNGAN: ProductType.TABUNGAN,
  PRODUCT_DEPOSITO: ProductType.DEPOSITO,
  PRODUCT_KREDIT: ProductType.KREDIT,
} as const;

type ProductMenuCategory = { specialType: ProductType; name: string; slug: string };

@Injectable()
export class PagesService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private redirects: RedirectsService,
  ) {}

  private async nextPageOrder(where: Prisma.PageWhereInput) {
    const result = await this.prisma.page.aggregate({
      where,
      _max: { order: true },
    });
    return Math.max(result._max.order ?? 0, 0) + 1;
  }

  private async nextMenuGroupOrder(
    headerPosition: HeaderMenuPosition,
    excludePageId?: string,
  ) {
    const [groups, rootLinks] = await Promise.all([
      this.prisma.page.aggregate({
        where: {
          isMenuGroup: true,
          headerPosition,
          deletedAt: null,
          ...(excludePageId ? { id: { not: excludePageId } } : {}),
        },
        _max: { order: true },
      }),
      this.prisma.pageStaticMenuLink.aggregate({
        where: { groupId: null, headerPosition },
        _max: { order: true },
      }),
    ]);
    return Math.max(groups._max.order ?? 0, rootLinks._max.order ?? 0, 0) + 1;
  }

  private async nextMenuChildOrder(groupId: string, excludeLinkId?: string) {
    const [pages, links, externalLinks] = await Promise.all([
      this.prisma.page.aggregate({
        where: { parentId: groupId, isMenuGroup: false, deletedAt: null },
        _max: { order: true },
      }),
      this.prisma.pageStaticMenuLink.aggregate({
        where: {
          groupId,
          ...(excludeLinkId ? { id: { not: excludeLinkId } } : {}),
        },
        _max: { order: true },
      }),
      this.prisma.pageExternalMenuLink.aggregate({
        where: { groupId, ...(excludeLinkId ? { id: { not: excludeLinkId } } : {}) },
        _max: { order: true },
      }),
    ]);
    return Math.max(
      pages._max.order ?? 0,
      links._max.order ?? 0,
      externalLinks._max.order ?? 0,
      0,
    ) + 1;
  }

  private defaultStaticLinkPosition(key: StaticMenuLinkKey) {
    if (key === 'ARTIKEL') return HeaderMenuPosition.AFTER_PRODUCTS;
    if (key === 'LAPORAN') return HeaderMenuPosition.AFTER_ARTICLES;
    return null;
  }

  private async nextRootStaticLinkOrder(
    key: StaticMenuLinkKey,
    headerPosition: HeaderMenuPosition | null,
    excludeId?: string,
  ) {
    if (headerPosition) {
      const [groups, rootLinks] = await Promise.all([
        this.prisma.page.aggregate({
          where: { isMenuGroup: true, headerPosition, deletedAt: null },
          _max: { order: true },
        }),
        this.prisma.pageStaticMenuLink.aggregate({
          where: {
            groupId: null,
            headerPosition,
            ...(excludeId ? { id: { not: excludeId } } : {}),
          },
          _max: { order: true },
        }),
      ]);
      return Math.max(groups._max.order ?? 0, rootLinks._max.order ?? 0, 0) + 1;
    }

    const rootLinks = await this.prisma.pageStaticMenuLink.aggregate({
      where: {
        groupId: null,
        headerPosition: null,
        key: {
          in: [
            'PRODUCT_TABUNGAN',
            'PRODUCT_DEPOSITO',
            'PRODUCT_KREDIT',
          ],
        },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      _max: { order: true },
    });
    if (getStaticMenuLinkDefinition(key).originalLocation !== 'PRODUCTS') {
      throw new BadRequestException('Pilih posisi header untuk link ini');
    }
    return Math.max(rootLinks._max.order ?? 0, 0) + 1;
  }

  private async applyMenuItemOrder(
    tx: Prisma.TransactionClient,
    linkId: string,
    linkType: 'static-link' | 'external-link',
    groupId: string | null,
    headerPosition: HeaderMenuPosition | null,
    requestedOrder: number,
  ) {
    const pageWhere: Prisma.PageWhereInput = groupId
      ? { parentId: groupId, isMenuGroup: false, deletedAt: null }
      : headerPosition
        ? { isMenuGroup: true, headerPosition, deletedAt: null }
        : { id: { in: [] } };
    const linkWhere: Prisma.PageStaticMenuLinkWhereInput = groupId
      ? { groupId }
      : headerPosition
        ? { groupId: null, headerPosition }
        : {
            groupId: null,
            headerPosition: null,
            key: { in: ['PRODUCT_TABUNGAN', 'PRODUCT_DEPOSITO', 'PRODUCT_KREDIT'] },
          };
    const [pages, links, externalLinks] = await Promise.all([
      tx.page.findMany({
        where: pageWhere,
        select: { id: true, title: true, order: true },
      }),
      tx.pageStaticMenuLink.findMany({
        where: linkWhere,
        select: { id: true, key: true, label: true, order: true },
      }),
      tx.pageExternalMenuLink.findMany({
        where: groupId ? { groupId } : { groupId: { in: [] } },
        select: { id: true, label: true, order: true },
      }),
    ]);
    const items = [
      ...pages.map((page) => ({ ...page, type: 'page' as const, label: page.title })),
      ...links.map((link) => ({
        ...link,
        type: 'static-link' as const,
        label: link.label ?? getStaticMenuLinkDefinition(link.key).defaultLabel,
      })),
      ...externalLinks.map((link) => ({ ...link, type: 'external-link' as const })),
    ].sort((a, b) => a.order - b.order || a.label.localeCompare(b.label, 'id-ID'));
    const currentIndex = items.findIndex((item) => item.type === linkType && item.id === linkId);
    if (currentIndex < 0) return;

    const [movingItem] = items.splice(currentIndex, 1);
    const targetIndex = Math.max(0, Math.min(items.length, requestedOrder - 1));
    items.splice(targetIndex, 0, movingItem);
    await Promise.all(items.map((item, index) => {
      if (item.type === 'page') {
        return tx.page.update({ where: { id: item.id }, data: { order: index + 1 } });
      }
      if (item.type === 'static-link') {
        return tx.pageStaticMenuLink.update({ where: { id: item.id }, data: { order: index + 1 } });
      }
      return tx.pageExternalMenuLink.update({ where: { id: item.id }, data: { order: index + 1 } });
    }));
  }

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
        dto.metaTitle || dto.metaDescription || dto.ogImageId)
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
      ? sanitizePageLayout(dto.layoutData, { restrictExternalFormActions: true })
      : undefined;
    if (layoutData) await this.validateLayoutMedia(layoutData);

    const slug = isMenuGroup
      ? null
      : await this.generateUniqueSlug(dto.slug || dto.title);
    let order = dto.order;
    if (order === undefined && !isMenuGroup && dto.parentId) {
      const parent = await this.prisma.page.findUnique({
        where: { id: dto.parentId },
        select: { isMenuGroup: true },
      });
      order = parent?.isMenuGroup
        ? await this.nextMenuChildOrder(dto.parentId)
        : await this.nextPageOrder({
            isMenuGroup: false,
            parentId: dto.parentId,
            deletedAt: null,
          });
    }
    if (order === undefined) {
      order = isMenuGroup
        ? await this.nextMenuGroupOrder(
            headerPosition ?? HeaderMenuPosition.AFTER_PROFILE,
          )
        : await this.nextPageOrder({
            isMenuGroup: false,
            parentId: null,
            deletedAt: null,
          });
    }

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
        order,
        parentId: dto.parentId ?? null,
        featuredImageId: dto.featuredImageId ?? null,
        metaTitle: dto.metaTitle,
        metaDescription: dto.metaDescription,
        ogImageId: dto.ogImageId ?? null,
        noindex: dto.noindex ?? false,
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
    const [staticLinks, externalLinks] = await Promise.all([
      this.prisma.pageStaticMenuLink.findMany({
        where: { groupId: { in: groupIds } },
        orderBy: [{ order: 'asc' }, { key: 'asc' }],
      }),
      this.prisma.pageExternalMenuLink.findMany({
        where: { groupId: { in: groupIds } },
        orderBy: [{ order: 'asc' }, { label: 'asc' }],
      }),
    ]);
    const productCategories = await this.prisma.productCategory.findMany({
      where: { specialType: { not: null } },
      select: { specialType: true, name: true, slug: true },
    });
    const categoriesByType = new Map(
      productCategories
        .filter((category): category is ProductMenuCategory => category.specialType !== null)
        .map((category) => [category.specialType, category]),
    );

    return induk.map((page) => ({
      ...page,
      children: semua.filter((child) => child.parentId === page.id),
      externalLinks: externalLinks.filter((link) => link.groupId === page.id),
      staticLinks: staticLinks
        .filter((link) => link.groupId === page.id)
        .map((link) =>
          this.toStaticMenuLinkSummary(
            link,
            categoriesByType.get(PRODUCT_CATEGORY_LINK_TYPE[link.key as keyof typeof PRODUCT_CATEGORY_LINK_TYPE]),
          ),
        ),
    }));
  }

  async reorderMenuItems(dto: ReorderMenuItemsDto, userId: string) {
    const firstItem = dto.items[0];
    if (!firstItem) {
      throw new BadRequestException('Pilih item navigasi yang akan diurutkan');
    }

    const identifiers = dto.items.map((item) => `${item.kind}:${item.id}`);
    if (new Set(identifiers).size !== identifiers.length) {
      throw new BadRequestException('Item urutan tidak boleh berulang');
    }

    const pageItems = dto.items.filter((item) => item.kind === 'PAGE');
    const staticLinkItems = dto.items.filter((item) => item.kind === 'STATIC_LINK');
    const externalLinkItems = dto.items.filter((item) => item.kind === 'EXTERNAL_LINK');

    await this.prisma.$transaction(async (tx) => {
      const [pages, staticLinks, externalLinks] = await Promise.all([
        tx.page.findMany({
          where: { id: { in: pageItems.map((item) => item.id) }, deletedAt: null },
          select: { id: true, title: true, isMenuGroup: true, parentId: true },
        }),
        tx.pageStaticMenuLink.findMany({
          where: { id: { in: staticLinkItems.map((item) => item.id) } },
          select: { id: true },
        }),
        tx.pageExternalMenuLink.findMany({
          where: { id: { in: externalLinkItems.map((item) => item.id) } },
          select: { id: true },
        }),
      ]);

      if (
        pages.length !== pageItems.length ||
        staticLinks.length !== staticLinkItems.length ||
        externalLinks.length !== externalLinkItems.length
      ) {
        throw new NotFoundException('Sebagian item navigasi tidak ditemukan');
      }

      const pageById = new Map(pages.map((page) => [page.id, page]));
      for (const item of pageItems) {
        const page = pageById.get(item.id)!;
        if (item.parentId === undefined) continue;
        const parentId = item.parentId || null;
        if (page.isMenuGroup && parentId) {
          throw new BadRequestException('Grup menu harus tetap berada di tingkat atas');
        }
        if (!page.isMenuGroup && parentId) {
          const parent = await tx.page.findUnique({
            where: { id: parentId },
            select: { id: true, parentId: true, deletedAt: true },
          });
          if (!parent || parent.deletedAt || parent.parentId || parent.id === page.id) {
            throw new BadRequestException('Pilih halaman induk tingkat atas yang valid');
          }
          const parentItem = pageItems.find((candidate) => candidate.id === parentId);
          if (parentItem?.parentId) {
            throw new BadRequestException('Halaman induk yang dipilih tidak boleh dipindahkan menjadi sub-halaman');
          }
          const childrenCount = await tx.page.count({
            where: { parentId: page.id, deletedAt: null },
          });
          if (childrenCount > 0) {
            throw new BadRequestException('Halaman yang memiliki sub-halaman tidak dapat dipindahkan ke dalam induk lain');
          }
        }
      }

      await Promise.all([
        ...pageItems.map((item) => tx.page.update({
          where: { id: item.id },
          data: {
            order: item.order,
            ...(item.parentId !== undefined ? { parentId: item.parentId || null } : {}),
          },
        })),
        ...staticLinkItems.map((item) => tx.pageStaticMenuLink.update({
          where: { id: item.id },
          data: { order: item.order },
        })),
        ...externalLinkItems.map((item) => tx.pageExternalMenuLink.update({
          where: { id: item.id },
          data: { order: item.order },
        })),
      ]);
    });

    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: firstItem.kind === 'PAGE'
        ? 'Page'
        : firstItem.kind === 'STATIC_LINK'
          ? 'PageStaticMenuLink'
          : 'PageExternalMenuLink',
      entityId: firstItem.id,
      summary: `Mengubah urutan navigasi (${dto.items.length} item)`,
      userId,
    });

    return { message: 'Urutan navigasi berhasil diperbarui' };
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
    const [publishedLinks, publishedExternalLinks, assignedLinks, staticLinksCatalog, productCategories] = await Promise.all([
      this.prisma.pageStaticMenuLink.findMany({
        where: { groupId: { in: groupIds } },
        orderBy: [{ order: 'asc' }, { key: 'asc' }],
      }),
      this.prisma.pageExternalMenuLink.findMany({
        where: { groupId: { in: groupIds } },
        orderBy: [{ order: 'asc' }, { label: 'asc' }],
      }),
      this.prisma.pageStaticMenuLink.findMany({
        where: {
          groupId: { not: null },
          group: { is: { isMenuGroup: true, deletedAt: null } },
        },
        select: { key: true },
      }),
      this.getStaticMenuLinkCatalog(),
      this.prisma.productCategory.findMany({
        orderBy: [{ order: 'asc' }, { name: 'asc' }],
        select: { id: true, name: true, slug: true, order: true, specialType: true },
      }),
    ]);
    const categoriesByType = new Map(
      productCategories
        .filter((category): category is ProductMenuCategory & { id: string; order: number } => category.specialType !== null)
        .map((category) => [category.specialType, category]),
    );

    return {
      pages: pages.map((page) => ({
        ...page,
        externalLinks: publishedExternalLinks.filter((link) => link.groupId === page.id),
        staticLinks: publishedLinks
          .filter((link) => link.groupId === page.id)
          .map((link) =>
            this.toStaticMenuLinkSummary(
              link,
              categoriesByType.get(PRODUCT_CATEGORY_LINK_TYPE[link.key as keyof typeof PRODUCT_CATEGORY_LINK_TYPE]),
            ),
          ),
      })),
      staticLinksCatalog,
      assignedStaticLinkKeys: assignedLinks.map((link) => link.key),
      productCategories: productCategories.map(({ specialType: _specialType, ...category }) => category),
    };
  }

  private toStaticMenuLinkSummary(link: {
    id: string;
    key: StaticMenuLinkKey;
    label: string | null;
    order: number;
    groupId: string | null;
    headerPosition: HeaderMenuPosition | null;
  }, category?: ProductMenuCategory) {
    const definition = getStaticMenuLinkDefinition(link.key);
    return {
      id: link.id,
      key: link.key,
      label: link.label ?? category?.name ?? definition.defaultLabel,
      customLabel: link.label,
      defaultLabel: category?.name ?? definition.defaultLabel,
      href: category ? `/produk/${category.slug}` : definition.href,
      originalLocation: definition.originalLocation,
      originalOrder: definition.originalOrder,
      order: link.order,
      groupId: link.groupId,
      headerPosition: link.headerPosition,
    };
  }

  async getStaticMenuLinkCatalog() {
    const [savedLinks, articleGroups, reportGroups, productCategories] = await Promise.all([
      this.prisma.pageStaticMenuLink.findMany(),
      this.prisma.page.aggregate({
        where: {
          isMenuGroup: true,
          headerPosition: HeaderMenuPosition.AFTER_PRODUCTS,
          deletedAt: null,
        },
        _max: { order: true },
      }),
      this.prisma.page.aggregate({
        where: {
          isMenuGroup: true,
          headerPosition: HeaderMenuPosition.AFTER_ARTICLES,
          deletedAt: null,
        },
        _max: { order: true },
      }),
      this.prisma.productCategory.findMany({
        where: { specialType: { not: null } },
        select: { specialType: true, name: true, slug: true },
      }),
    ]);
    const byKey = new Map(savedLinks.map((link) => [link.key, link]));
    const categoriesByType = new Map(
      productCategories
        .filter((category): category is ProductMenuCategory => category.specialType !== null)
        .map((category) => [category.specialType, category]),
    );

    return getStaticMenuLinkCatalog()
      .filter((definition) =>
        definition.originalLocation !== 'PRODUCTS' ||
        categoriesByType.has(PRODUCT_CATEGORY_LINK_TYPE[definition.key as keyof typeof PRODUCT_CATEGORY_LINK_TYPE]),
      )
      .map((definition) => {
      const saved = byKey.get(definition.key);
      const category = categoriesByType.get(
        PRODUCT_CATEGORY_LINK_TYPE[definition.key as keyof typeof PRODUCT_CATEGORY_LINK_TYPE],
      );
      const defaultOrder = definition.originalLocation === 'PRODUCTS'
        ? definition.originalOrder + 1
        : definition.key === 'ARTIKEL'
          ? (articleGroups._max.order ?? 0) + 1
          : (reportGroups._max.order ?? 0) + 1;
      return {
        ...definition,
        ...(category ? { defaultLabel: category.name, href: `/produk/${category.slug}` } : {}),
        id: saved?.id ?? null,
        label: saved?.label ?? category?.name ?? definition.defaultLabel,
        customLabel: saved?.label ?? null,
        groupId: saved?.groupId ?? null,
        headerPosition: saved
          ? saved.headerPosition
          : this.defaultStaticLinkPosition(definition.key),
        order: saved?.order ?? defaultOrder,
      };
      });
  }

  async saveStaticMenuLink(
    groupId: string | null,
    dto: SaveStaticMenuLinkDto,
    userId: string,
  ) {
    const group = groupId
      ? await this.prisma.page.findUnique({ where: { id: groupId } })
      : null;
    if (groupId && (!group || group.deletedAt || !group.isMenuGroup || group.parentId)) {
      throw new BadRequestException('Pilih grup menu yang masih aktif');
    }

    const existing = await this.prisma.pageStaticMenuLink.findUnique({
      where: { key: dto.key },
    });
    const headerPosition = groupId
      ? null
      : dto.headerPosition !== undefined
        ? dto.headerPosition
        : existing?.groupId === null
          ? existing.headerPosition
          : this.defaultStaticLinkPosition(dto.key);
    if (
      !groupId &&
      headerPosition === null &&
      getStaticMenuLinkDefinition(dto.key).originalLocation !== 'PRODUCTS'
    ) {
      throw new BadRequestException('Pilih posisi navbar untuk link ini');
    }
    if (
      !groupId &&
      headerPosition !== null &&
      getStaticMenuLinkDefinition(dto.key).originalLocation === 'PRODUCTS'
    ) {
      throw new BadRequestException('Link produk harus berada di dropdown Produk atau grup menu');
    }
    const label = this.normalizeStaticMenuLinkLabel(dto.key, dto.label);
    const samePlacement = Boolean(
      existing &&
      existing.groupId === groupId &&
      existing.headerPosition === headerPosition,
    );
    let order = dto.order;
    if (order === undefined) {
      order = samePlacement
        ? existing!.order
        : groupId
          ? await this.nextMenuChildOrder(groupId, existing?.id)
          : await this.nextRootStaticLinkOrder(
              dto.key,
              headerPosition,
              existing?.id,
            );
    }
    const link = await this.prisma.$transaction(async (tx) => {
      const savedLink = existing
        ? await tx.pageStaticMenuLink.update({
            where: { key: dto.key },
            data: {
              groupId,
              headerPosition,
              ...(dto.label !== undefined ? { label } : {}),
              order,
            },
          })
        : await tx.pageStaticMenuLink.create({
            data: {
              key: dto.key,
              groupId,
              headerPosition,
              label,
              order,
            },
          });
      await this.applyMenuItemOrder(
        tx,
        savedLink.id,
        'static-link',
        groupId,
        headerPosition,
        order,
      );
      return tx.pageStaticMenuLink.findUnique({ where: { id: savedLink.id } });
    });
    if (!link) throw new NotFoundException('Link statis tidak ditemukan setelah disimpan');

    await this.audit.catat({
      action: existing ? AuditAction.UPDATE : AuditAction.CREATE,
      entity: 'PageStaticMenuLink',
      entityId: link.id,
      summary: `${existing ? 'Mengubah' : 'Menambahkan'} link statis ${dto.key} ${group
        ? `di grup ${group.title}`
        : headerPosition
          ? `di posisi navbar ${headerPosition}`
          : 'di dropdown Produk'}`,
      userId,
    });

    const specialType = PRODUCT_CATEGORY_LINK_TYPE[
      dto.key as keyof typeof PRODUCT_CATEGORY_LINK_TYPE
    ];
    const category = specialType
      ? await this.prisma.productCategory.findUnique({
          where: { specialType },
          select: { name: true, slug: true },
        })
      : null;
    return this.toStaticMenuLinkSummary(
      link,
      category && specialType ? { ...category, specialType } : undefined,
    );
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

    const headerPosition = this.defaultStaticLinkPosition(link.key);
    const definition = getStaticMenuLinkDefinition(link.key);
    const order = definition.originalLocation === 'PRODUCTS'
      ? definition.originalOrder + 1
      : await this.nextRootStaticLinkOrder(link.key, headerPosition, linkId);
    await this.prisma.pageStaticMenuLink.update({
      where: { id: linkId },
      data: { groupId: null, headerPosition, label: null, order },
    });
    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: 'PageStaticMenuLink',
      entityId: link.id,
      summary: `Melepas link statis ${link.key} dari grup: ${link.group?.title ?? 'grup menu'}`,
      userId,
    });

    return { message: 'Link statis kembali ke posisi dan label asal' };
  }

  private normalizeExternalMenuLinkHref(value: string) {
    const href = value.trim();
    let parsed: URL;
    try {
      parsed = new URL(href);
    } catch {
      throw new BadRequestException('Masukkan URL website yang valid');
    }
    if (
      !['http:', 'https:'].includes(parsed.protocol) ||
      parsed.username ||
      parsed.password
    ) {
      throw new BadRequestException('URL tautan eksternal harus menggunakan http:// atau https://');
    }
    return parsed.toString();
  }

  async saveExternalMenuLink(
    groupId: string,
    dto: SaveExternalMenuLinkDto,
    userId: string,
    linkId?: string,
  ) {
    const group = await this.prisma.page.findUnique({
      where: { id: groupId },
      select: { id: true, title: true, isMenuGroup: true, parentId: true, deletedAt: true },
    });
    if (!group || group.deletedAt || !group.isMenuGroup || group.parentId) {
      throw new BadRequestException('Pilih grup menu yang masih aktif');
    }

    const existing = linkId
      ? await this.prisma.pageExternalMenuLink.findFirst({
          where: { id: linkId, groupId },
        })
      : null;
    if (linkId && !existing) {
      throw new NotFoundException('Tautan eksternal tidak ditemukan di grup ini');
    }

    const label = dto.label.trim();
    if (!label) throw new BadRequestException('Judul tautan wajib diisi');
    const href = this.normalizeExternalMenuLinkHref(dto.href);
    const order = dto.order ?? existing?.order ?? await this.nextMenuChildOrder(groupId);
    const link = await this.prisma.$transaction(async (tx) => {
      const saved = existing
        ? await tx.pageExternalMenuLink.update({
            where: { id: existing.id },
            data: { label, href, order },
          })
        : await tx.pageExternalMenuLink.create({
            data: { groupId, label, href, order },
          });
      await this.applyMenuItemOrder(tx, saved.id, 'external-link', groupId, null, order);
      return tx.pageExternalMenuLink.findUnique({ where: { id: saved.id } });
    });
    if (!link) throw new NotFoundException('Tautan eksternal tidak ditemukan setelah disimpan');

    await this.audit.catat({
      action: existing ? AuditAction.UPDATE : AuditAction.CREATE,
      entity: 'PageExternalMenuLink',
      entityId: link.id,
      summary: `${existing ? 'Mengubah' : 'Menambahkan'} tautan eksternal "${label}" di grup ${group.title}`,
      userId,
    });

    return link;
  }

  async removeExternalMenuLink(groupId: string, linkId: string, userId: string) {
    const link = await this.prisma.pageExternalMenuLink.findFirst({
      where: { id: linkId, groupId },
      include: { group: { select: { title: true } } },
    });
    if (!link) throw new NotFoundException('Tautan eksternal tidak ditemukan');

    await this.prisma.pageExternalMenuLink.delete({ where: { id: linkId } });
    await this.audit.catat({
      action: AuditAction.DELETE,
      entity: 'PageExternalMenuLink',
      entityId: link.id,
      summary: `Menghapus tautan eksternal "${link.label}" dari grup ${link.group.title}`,
      userId,
    });

    return { message: 'Tautan eksternal dihapus dari grup menu' };
  }

  async findOne(id: string) {
    const page = await this.prisma.page.findUnique({
      where: { id },
      include: {
        featuredImage: true,
        ogImage: true,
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
        ogImage: true,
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
      dto.metaDescription !== undefined ||
      dto.ogImageId !== undefined
    )) {
      throw new BadRequestException(
        'Grup menu hanya memiliki judul dan pengaturan navigasi',
      );
    }
    if (dto.parentId) {
      await this.validateParent(dto.parentId, id);
    }

    const layoutData =
      dto.layoutData == null
        ? undefined
        : sanitizePageLayout(dto.layoutData, {
            restrictExternalFormActions: true,
            allowedExistingFormActions: collectExistingFormActions(page.layoutData),
          });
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
    if (dto.ogImageId !== undefined) {
      data.ogImageId = dto.ogImageId || null;
    }
    if (dto.noindex !== undefined) data.noindex = dto.noindex;

    if (dto.order === undefined) {
      const parentChanged =
        dto.parentId !== undefined && (dto.parentId || null) !== page.parentId;
      const positionChanged =
        page.isMenuGroup &&
        dto.headerPosition !== undefined &&
        dto.headerPosition !== page.headerPosition;
      if (parentChanged || positionChanged) {
        if (page.isMenuGroup) {
          data.order = await this.nextMenuGroupOrder(
            dto.headerPosition ??
              page.headerPosition ??
              HeaderMenuPosition.AFTER_PROFILE,
            id,
          );
        } else {
          const nextParentId =
            dto.parentId !== undefined ? dto.parentId || null : page.parentId;
          const parent = nextParentId
            ? await this.prisma.page.findUnique({
                where: { id: nextParentId },
                select: { isMenuGroup: true },
              })
            : null;
          data.order = parent?.isMenuGroup
            ? await this.nextMenuChildOrder(nextParentId!)
            : await this.nextPageOrder({
                isMenuGroup: false,
                parentId: nextParentId,
                deletedAt: null,
                id: { not: id },
              });
        }
      }
    }

    const hasil = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.page.update({ where: { id }, data });
      // Halaman yang sudah tayang berganti alamat: alihkan alamat lama secara permanen.
      if (
        page.status === PostStatus.PUBLISHED &&
        page.slug &&
        updated.slug &&
        page.slug !== updated.slug
      ) {
        await this.redirects.recordMove(`/${page.slug}`, `/${updated.slug}`, tx);
      }
      return updated;
    });

    await this.audit.catat({
      action: AuditAction.UPDATE,
      entity: 'Page',
      entityId: id,
      summary: `${hasil.isMenuGroup ? 'Mengubah grup menu' : 'Mengubah halaman'}: ${hasil.title}`,
      userId,
    });

    return this.withLayoutMedia(hasil);
  }

  private async validateLayoutMedia(layout: PersistedPageLayoutData) {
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
        if (block.component === 'company-history') {
          for (const id of collectCompanyHistoryMediaIds(block.props)) ids.add(id);
        }
        if (block.component === 'vision-mission') {
          for (const id of collectVisionMissionMediaIds(block.props)) ids.add(id);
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
  >(
    page: T,
  ): Promise<Omit<T, 'layoutData'> & { layoutData: HydratedPageLayoutData | null }> {
    if (!page.layoutData) return { ...page, layoutData: null };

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
        if (block.component === 'company-history') {
          for (const id of collectCompanyHistoryMediaIds(block.props)) ids.add(id);
        }
        if (block.component === 'vision-mission') {
          for (const id of collectVisionMissionMediaIds(block.props)) ids.add(id);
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
    const byId = new Map(media.map((item) => [item.id, item] as const));

    const enriched: HydratedPageLayoutData = {
      ...layout,
      sections: layout.sections.map((section) => ({
        ...section,
        blocks: section.blocks.map((block): HydratedPageBuilderBlock => {
          if (block.component === 'vision-mission') {
            return {
              ...block,
              props: attachVisionMissionMedia(
                block.props,
                (id) => byId.get(id),
              ) as HydratedPageBlockProps,
            };
          }
          if (block.component === 'company-history') {
            return {
              ...block,
              props: attachCompanyHistoryMedia(
                block.props,
                (id) => byId.get(id),
              ) as HydratedPageBlockProps,
            };
          }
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
            } as HydratedPageBlockProps,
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
      const [pageChildren, staticChildren, externalChildren] = await Promise.all([
        this.prisma.page.count({ where: { parentId: id, deletedAt: null } }),
        this.prisma.pageStaticMenuLink.count({ where: { groupId: id } }),
        this.prisma.pageExternalMenuLink.count({ where: { groupId: id } }),
      ]);
      if (pageChildren > 0 || staticChildren > 0 || externalChildren > 0) {
        throw new BadRequestException(
          'Pindahkan semua sub-halaman dan tautan sebelum menghapus grup menu',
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

    let order: number;
    if (page.isMenuGroup) {
      order = await this.nextPageOrder({
        isMenuGroup: true,
        headerPosition: page.headerPosition,
        deletedAt: null,
      });
    } else if (page.parentId) {
      const parent = await this.prisma.page.findUnique({
        where: { id: page.parentId },
        select: { isMenuGroup: true },
      });
      order = parent?.isMenuGroup
        ? await this.nextMenuChildOrder(page.parentId)
        : await this.nextPageOrder({
            isMenuGroup: false,
            parentId: page.parentId,
            deletedAt: null,
          });
    } else {
      order = await this.nextPageOrder({
        isMenuGroup: false,
        parentId: null,
        deletedAt: null,
      });
    }

    await this.prisma.page.update({
      where: { id },
      data: { deletedAt: null, deletedById: null, order },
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
      const [pageChildren, staticChildren, externalChildren] = await Promise.all([
        this.prisma.page.count({ where: { parentId: id } }),
        this.prisma.pageStaticMenuLink.count({ where: { groupId: id } }),
        this.prisma.pageExternalMenuLink.count({ where: { groupId: id } }),
      ]);
      if (pageChildren > 0 || staticChildren > 0 || externalChildren > 0) {
        throw new BadRequestException(
          'Pindahkan semua halaman dan tautan sebelum menghapus grup menu permanen',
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

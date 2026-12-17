import type {
  HeaderMenuPosition,
  PublishedPageNavigation,
  StaticMenuLinkCatalogItem,
  StaticMenuLinkKey,
} from "@/features/pages/usePages";

export type HeaderPreviewItem = {
  key: string;
  label: string;
  dropdown: boolean;
  children?: { key: string; label: string }[];
};

const FALLBACK_STATIC_LINKS: StaticMenuLinkCatalogItem[] = [
  {
    id: null,
    key: "PRODUCT_TABUNGAN",
    defaultLabel: "Tabungan",
    label: "Tabungan",
    customLabel: null,
    href: "/produk/tabungan",
    originalLocation: "PRODUCTS",
    originalOrder: 0,
    groupId: null,
    headerPosition: null,
    order: 1,
  },
  {
    id: null,
    key: "PRODUCT_DEPOSITO",
    defaultLabel: "Deposito",
    label: "Deposito",
    customLabel: null,
    href: "/produk/deposito",
    originalLocation: "PRODUCTS",
    originalOrder: 1,
    groupId: null,
    headerPosition: null,
    order: 2,
  },
  {
    id: null,
    key: "PRODUCT_KREDIT",
    defaultLabel: "Kredit",
    label: "Kredit",
    customLabel: null,
    href: "/produk/kredit",
    originalLocation: "PRODUCTS",
    originalOrder: 2,
    groupId: null,
    headerPosition: null,
    order: 3,
  },
  {
    id: null,
    key: "ARTIKEL",
    defaultLabel: "Artikel",
    label: "Artikel",
    customLabel: null,
    href: "/artikel",
    originalLocation: "ARTIKEL",
    originalOrder: 0,
    groupId: null,
    headerPosition: "AFTER_PRODUCTS",
    order: 999,
  },
  {
    id: null,
    key: "LAPORAN",
    defaultLabel: "Laporan",
    label: "Laporan",
    customLabel: null,
    href: "/laporan",
    originalLocation: "LAPORAN",
    originalOrder: 0,
    groupId: null,
    headerPosition: "AFTER_ARTICLES",
    order: 999,
  },
];

const HEADER_POSITIONS: HeaderMenuPosition[] = [
  "BEFORE_PROFILE",
  "AFTER_PROFILE",
  "AFTER_PRODUCTS",
  "AFTER_ARTICLES",
  "AFTER_REPORTS",
];

function compareOrder(a: { order: number; label: string }, b: { order: number; label: string }) {
  return a.order - b.order || a.label.localeCompare(b.label, "id-ID");
}

/** Mirrors web/src/components/layout/nav.ts for the page-list header preview. */
export function buildHeaderPreview(
  navigation: PublishedPageNavigation | undefined,
): HeaderPreviewItem[] {
  const pages = navigation?.pages ?? [];
  const catalog = navigation?.staticLinksCatalog ?? FALLBACK_STATIC_LINKS;
  const assigned = new Set<StaticMenuLinkKey>(navigation?.assignedStaticLinkKeys ?? []);

  const atPosition = (position: HeaderMenuPosition): HeaderPreviewItem[] => {
    const groups = pages
      .filter((page) => page.isMenuGroup && (page.headerPosition ?? "AFTER_PROFILE") === position)
      .map((group) => {
        const children = [
          ...(group.children ?? []).flatMap((child) =>
            child.slug ? [{ key: `page:${child.id}`, label: child.title, order: child.order }] : [],
          ),
          ...(group.staticLinks ?? []).map((link) => ({
            key: `static:${link.key}`,
            label: link.label || link.defaultLabel,
            order: link.order,
          })),
          ...(group.externalLinks ?? []).map((link) => ({
            key: `external:${link.id}`,
            label: link.label,
            order: link.order,
          })),
        ]
          .sort(compareOrder)
          .map(({ key, label }) => ({ key, label }));
        return {
          key: `group:${group.id}`,
          label: group.title,
          order: group.order,
          dropdown: children.length > 0,
          children,
        };
      });
    const links = catalog
      .filter((link) =>
        link.originalLocation !== "PRODUCTS" &&
        !assigned.has(link.key) &&
        link.groupId === null &&
        link.headerPosition === position,
      )
      .map((link) => ({
        key: `link:${link.key}`,
        label: link.label || link.defaultLabel,
        order: link.order,
        dropdown: false,
      }));

    return [...groups, ...links].sort(compareOrder);
  };

  const productLinks: { key: string; label: string; href: string }[] = catalog
    .filter((link) =>
      link.originalLocation === "PRODUCTS" &&
      link.headerPosition === null &&
      !assigned.has(link.key),
    )
    .sort(compareOrder)
    .map((link) => ({
      key: `product:${link.key}`,
      label: link.label || link.defaultLabel,
      href: link.href,
    }));
  const linkedProductHrefs = new Set([
    ...catalog
      .filter((link) => link.originalLocation === "PRODUCTS")
      .map((link) => link.href),
    ...pages.flatMap((page) => page.staticLinks?.map((link) => link.href) ?? []),
  ]);

  for (const category of [...(navigation?.productCategories ?? [])].sort(
    (a, b) => a.order - b.order || a.name.localeCompare(b.name, "id-ID"),
  )) {
    const href = `/produk/${category.slug}`;
    if (linkedProductHrefs.has(href)) continue;
    productLinks.push({ key: `product:${category.id}`, label: category.name, href });
    linkedProductHrefs.add(href);
  }

  const profile = pages.find(
    (page) => !page.isMenuGroup && !page.parentId && page.slug === "profil",
  ) ?? pages.find(
    (page) =>
      !page.isMenuGroup &&
      !page.parentId &&
      page.title.trim().toLocaleLowerCase("id-ID") === "profil",
  );
  const profileChildren = (profile?.children ?? []).filter((child) => child.slug);

  const shown: HeaderPreviewItem[] = [];
  for (const position of HEADER_POSITIONS) {
    if (position === "AFTER_PROFILE" && profileChildren.length > 0) {
      shown.push({
        key: `page:${profile?.id}`,
        label: "Profil",
        dropdown: true,
        children: profileChildren.map((child) => ({ key: `page:${child.id}`, label: child.title })),
      });
    }

    shown.push(...atPosition(position));

    if (position === "AFTER_PROFILE" && productLinks.length > 0) {
      shown.push({
        key: "products",
        label: "Produk",
        dropdown: true,
        children: productLinks.map(({ key, label }) => ({ key, label })),
      });
    }
  }

  return shown;
}

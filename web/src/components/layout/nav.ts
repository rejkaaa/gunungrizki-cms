import type {
  HeaderMenuPosition,
  PageNode,
  PublishedNavigation,
  StaticMenuLinkCatalogItem,
  StaticMenuLinkKey,
} from "@/lib/api";
import { WA_NUMBER } from "@/lib/kontak";

export type NavLink = {
  label: string;
  href: string;
  external?: boolean;
};

export type NavItem = {
  label: string;
  href?: string;
  external?: boolean;
  activePrefix?: string;
  children?: NavLink[];
};

export const CONTACT_ITEM: NavLink = {
  label: "Hubungi CS",
  href: `https://wa.me/${WA_NUMBER}`,
  external: true,
};

export const FOOTER_LINKS: NavLink[] = [
  { label: "Beranda", href: "/" },
  { label: "Profil", href: "/profil" },
  { label: "Tabungan", href: "/produk/tabungan" },
  { label: "Deposito", href: "/produk/deposito" },
  { label: "Kredit", href: "/produk/kredit" },
  { label: "Artikel", href: "/artikel" },
  { label: "Laporan", href: "/laporan" },
];

const FALLBACK_STATIC_LINKS: StaticMenuLinkCatalogItem[] = [
  { id: null, key: "PRODUCT_TABUNGAN", defaultLabel: "Tabungan", label: "Tabungan", customLabel: null, href: "/produk/tabungan", originalLocation: "PRODUCTS", originalOrder: 0, groupId: null, headerPosition: null, order: 1 },
  { id: null, key: "PRODUCT_DEPOSITO", defaultLabel: "Deposito", label: "Deposito", customLabel: null, href: "/produk/deposito", originalLocation: "PRODUCTS", originalOrder: 1, groupId: null, headerPosition: null, order: 2 },
  { id: null, key: "PRODUCT_KREDIT", defaultLabel: "Kredit", label: "Kredit", customLabel: null, href: "/produk/kredit", originalLocation: "PRODUCTS", originalOrder: 2, groupId: null, headerPosition: null, order: 3 },
  { id: null, key: "ARTIKEL", defaultLabel: "Artikel", label: "Artikel", customLabel: null, href: "/artikel", originalLocation: "ARTIKEL", originalOrder: 0, groupId: null, headerPosition: "AFTER_PRODUCTS", order: 999 },
  { id: null, key: "LAPORAN", defaultLabel: "Laporan", label: "Laporan", customLabel: null, href: "/laporan", originalLocation: "LAPORAN", originalOrder: 0, groupId: null, headerPosition: "AFTER_ARTICLES", order: 999 },
];

function navigationItemsAt(
  pages: readonly PageNode[] | null | undefined,
  catalog: readonly StaticMenuLinkCatalogItem[],
  assigned: ReadonlySet<StaticMenuLinkKey>,
  position: HeaderMenuPosition,
): NavItem[] {
  const groups = (pages ?? [])
    .filter((page) => page.isMenuGroup && (page.headerPosition ?? "AFTER_PROFILE") === position)
    .map((group) => {
      const children = [
        ...(group.children ?? []).flatMap((child) =>
          child.slug
            ? [{ label: child.title, href: `/${child.slug}`, order: child.order, external: false }]
            : [],
        ),
        ...(group.staticLinks ?? []).map((link) => ({
          label: link.label,
          href: link.href,
          order: link.order,
          external: false,
        })),
        ...(group.externalLinks ?? []).map((link) => ({
          label: link.label,
          href: link.href,
          order: link.order,
          external: true,
        })),
      ]
        .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label, "id-ID"))
        .map(({ label, href, external }) => ({
          label,
          href,
          ...(external ? { external: true } : {}),
        }));

      return children.length > 0
        ? { label: group.title, children, order: group.order }
        : { label: group.title, order: group.order };
    });
  const standaloneLinks = catalog
    .filter((link) =>
      link.originalLocation !== "PRODUCTS" &&
      !assigned.has(link.key) &&
      link.groupId === null &&
      link.headerPosition === position,
    )
    .map((link) => ({ label: link.label || link.defaultLabel, href: link.href, order: link.order }));

  return [...groups, ...standaloneLinks]
    .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label, "id-ID"))
    .map((item): NavItem => {
      if ("children" in item && item.children) {
        return { label: item.label, children: item.children };
      }
      if ("href" in item) return { label: item.label, href: item.href };
      return { label: item.label };
    });
}

/** Halaman CMS dan tautan statis berbagi grup; tautan yang dipindah hilang dari slot asalnya. */
export function buildNavItems(navigation: PublishedNavigation | null | undefined): NavItem[] {
  const pages = navigation?.pages ?? [];
  const catalog = navigation?.staticLinksCatalog ?? FALLBACK_STATIC_LINKS;
  const assigned = new Set<StaticMenuLinkKey>(navigation?.assignedStaticLinkKeys ?? []);
  const productLinks: NavLink[] = catalog
    .filter((link) =>
      link.originalLocation === "PRODUCTS" &&
      link.headerPosition === null &&
      !assigned.has(link.key),
    )
    .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label, "id-ID"))
    .map((link) => ({ label: link.label || link.defaultLabel, href: link.href }));
  const linkedHrefs = new Set([
    ...catalog
      .filter((link) => link.originalLocation === "PRODUCTS")
      .map((link) => link.href),
    ...pages.flatMap((page) => page.staticLinks?.map((link) => link.href) ?? []),
  ]);
  for (const category of [...(navigation?.productCategories ?? [])].sort(
    (a, b) => a.order - b.order || a.name.localeCompare(b.name, "id-ID"),
  )) {
    const href = `/produk/${category.slug}`;
    if (linkedHrefs.has(href)) continue;
    productLinks.push({ label: category.name, href });
    linkedHrefs.add(href);
  }

  const profile = pages?.find(
    (page) => !page.isMenuGroup && !page.parentId && page.slug === "profil",
  ) ?? pages?.find(
    (page) =>
      !page.isMenuGroup &&
      !page.parentId &&
      page.title.trim().toLocaleLowerCase("id-ID") === "profil",
  );

  const profileLinks: NavLink[] = (profile?.children ?? []).flatMap((child) =>
    child.slug ? [{ label: child.title, href: `/${child.slug}` }] : [],
  );

  const profileItem: NavItem | null = profileLinks.length > 0
    ? { label: "Profil", children: profileLinks }
    : null;

  return [
    ...navigationItemsAt(pages, catalog, assigned, "BEFORE_PROFILE"),
    ...(profileItem ? [profileItem] : []),
    ...navigationItemsAt(pages, catalog, assigned, "AFTER_PROFILE"),
    ...(productLinks.length > 0 ? [{ label: "Produk", children: productLinks }] : []),
    ...navigationItemsAt(pages, catalog, assigned, "AFTER_PRODUCTS"),
    ...navigationItemsAt(pages, catalog, assigned, "AFTER_ARTICLES"),
    ...navigationItemsAt(pages, catalog, assigned, "AFTER_REPORTS"),
  ];
}

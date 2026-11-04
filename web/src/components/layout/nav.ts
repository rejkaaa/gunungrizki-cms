import type {
  HeaderMenuPosition,
  PageNode,
  PublishedNavigation,
  StaticMenuLinkCatalogItem,
  StaticMenuLinkKey,
} from "@/lib/api";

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
  href: "https://wa.me/6281226620088",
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
  { key: "PRODUCT_TABUNGAN", defaultLabel: "Tabungan", href: "/produk/tabungan", originalLocation: "PRODUCTS", originalOrder: 0 },
  { key: "PRODUCT_DEPOSITO", defaultLabel: "Deposito", href: "/produk/deposito", originalLocation: "PRODUCTS", originalOrder: 1 },
  { key: "PRODUCT_KREDIT", defaultLabel: "Kredit", href: "/produk/kredit", originalLocation: "PRODUCTS", originalOrder: 2 },
  { key: "ARTIKEL", defaultLabel: "Artikel", href: "/artikel", originalLocation: "ARTIKEL", originalOrder: 0 },
  { key: "LAPORAN", defaultLabel: "Laporan", href: "/laporan", originalLocation: "LAPORAN", originalOrder: 0 },
];

function menuGroupsAt(
  pages: readonly PageNode[] | null | undefined,
  position: HeaderMenuPosition,
): NavItem[] {
  return (pages ?? [])
    .filter((page) => page.isMenuGroup && (page.headerPosition ?? "AFTER_PROFILE") === position)
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, "id-ID"))
    .map((group) => {
      const children = [
        ...(group.children ?? []).flatMap((child) =>
          child.slug
            ? [{ label: child.title, href: `/${child.slug}`, order: child.order }]
            : [],
        ),
        ...(group.staticLinks ?? []).map((link) => ({
          label: link.label,
          href: link.href,
          order: link.order,
        })),
      ]
        .sort((a, b) => a.order - b.order || a.label.localeCompare(b.label, "id-ID"))
        .map(({ label, href }) => ({ label, href }));

      return children.length > 0
        ? { label: group.title, children }
        : { label: group.title };
    });
}

/** Halaman CMS dan tautan statis berbagi grup; tautan yang dipindah hilang dari slot asalnya. */
export function buildNavItems(navigation: PublishedNavigation | null | undefined): NavItem[] {
  const pages = navigation?.pages ?? [];
  const catalog = navigation?.staticLinksCatalog ?? FALLBACK_STATIC_LINKS;
  const assigned = new Set<StaticMenuLinkKey>(navigation?.assignedStaticLinkKeys ?? []);
  const staticLink = (key: StaticMenuLinkKey) => catalog.find((link) => link.key === key);
  const productLinks: NavLink[] = [
    "PRODUCT_TABUNGAN",
    "PRODUCT_DEPOSITO",
    "PRODUCT_KREDIT",
  ].flatMap((key) => {
    const link = staticLink(key as StaticMenuLinkKey);
    return link && !assigned.has(link.key)
      ? [{ label: link.defaultLabel, href: link.href }]
      : [];
  });
  const articleLink = staticLink("ARTIKEL");
  const reportLink = staticLink("LAPORAN");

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
    ...menuGroupsAt(pages, "BEFORE_PROFILE"),
    ...(profileItem ? [profileItem] : []),
    ...menuGroupsAt(pages, "AFTER_PROFILE"),
    ...(productLinks.length > 0 ? [{ label: "Produk", children: productLinks }] : []),
    ...menuGroupsAt(pages, "AFTER_PRODUCTS"),
    ...(articleLink && !assigned.has("ARTIKEL")
      ? [{ label: articleLink.defaultLabel, href: articleLink.href }]
      : []),
    ...menuGroupsAt(pages, "AFTER_ARTICLES"),
    ...(reportLink && !assigned.has("LAPORAN")
      ? [{ label: reportLink.defaultLabel, href: reportLink.href }]
      : []),
    ...menuGroupsAt(pages, "AFTER_REPORTS"),
  ];
}

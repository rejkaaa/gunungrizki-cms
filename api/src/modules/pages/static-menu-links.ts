export const STATIC_MENU_LINK_KEYS = [
  'PRODUCT_TABUNGAN',
  'PRODUCT_DEPOSITO',
  'PRODUCT_KREDIT',
  'ARTIKEL',
  'LAPORAN',
] as const;

export type StaticMenuLinkKey = (typeof STATIC_MENU_LINK_KEYS)[number];

export type StaticMenuLinkDefinition = {
  key: StaticMenuLinkKey;
  defaultLabel: string;
  href: string;
  originalLocation: 'PRODUCTS' | 'ARTIKEL' | 'LAPORAN';
  originalOrder: number;
};

export const STATIC_MENU_LINKS: Record<StaticMenuLinkKey, StaticMenuLinkDefinition> = {
  PRODUCT_TABUNGAN: {
    key: 'PRODUCT_TABUNGAN',
    defaultLabel: 'Tabungan',
    href: '/produk/tabungan',
    originalLocation: 'PRODUCTS',
    originalOrder: 0,
  },
  PRODUCT_DEPOSITO: {
    key: 'PRODUCT_DEPOSITO',
    defaultLabel: 'Deposito',
    href: '/produk/deposito',
    originalLocation: 'PRODUCTS',
    originalOrder: 1,
  },
  PRODUCT_KREDIT: {
    key: 'PRODUCT_KREDIT',
    defaultLabel: 'Kredit',
    href: '/produk/kredit',
    originalLocation: 'PRODUCTS',
    originalOrder: 2,
  },
  ARTIKEL: {
    key: 'ARTIKEL',
    defaultLabel: 'Artikel',
    href: '/artikel',
    originalLocation: 'ARTIKEL',
    originalOrder: 0,
  },
  LAPORAN: {
    key: 'LAPORAN',
    defaultLabel: 'Laporan',
    href: '/laporan',
    originalLocation: 'LAPORAN',
    originalOrder: 0,
  },
};

export function getStaticMenuLinkDefinition(key: StaticMenuLinkKey) {
  return STATIC_MENU_LINKS[key];
}

export function getStaticMenuLinkCatalog() {
  return STATIC_MENU_LINK_KEYS.map((key) => STATIC_MENU_LINKS[key]);
}

import type { HydratedPageLayoutData } from "./page-layout";
import type { PublishedDocumentArchive } from "./laporan-types";

declare const process: {
  env: {
    API_URL?: string;
  };
};

export type Media = {
  id: string;
  filename: string;
  storedName: string;
  alt: string | null;
  width: number | null;
  height: number | null;
};

export type Post = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  content: string;
  publishedAt: string | null;
  author: { id: string; name: string };
  featuredImage: Media | null;
  featuredImageFocalX?: number;
  featuredImageFocalY?: number;
  ogImage: Media | null;
  updatedAt?: string;
  noindex?: boolean;
  gallery?: { order: number; media: Media }[];
  categories?: { id: string; name: string; slug: string }[];
  categoryIds?: string[];
  /** Kompatibilitas untuk respons API versi lama. */
  category?: { id: string; name: string; slug: string } | null;
  categoryId?: string | null;
};

export type PublishedPostSummary = Pick<
  Post,
  | "id"
  | "title"
  | "slug"
  | "excerpt"
  | "publishedAt"
  | "featuredImage"
  | "featuredImageFocalX"
  | "featuredImageFocalY"
  | "updatedAt"
  | "noindex"
  | "gallery"
  | "categories"
  | "category"
  | "categoryIds"
  | "categoryId"
>;

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  order: number;
  _count?: { posts: number };
};

export type Paginated<T> = {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export type HeaderMenuPosition =
  | "BEFORE_PROFILE"
  | "AFTER_PROFILE"
  | "AFTER_PRODUCTS"
  | "AFTER_ARTICLES"
  | "AFTER_REPORTS";

export type StaticMenuLinkKey =
  | "PRODUCT_TABUNGAN"
  | "PRODUCT_DEPOSITO"
  | "PRODUCT_KREDIT"
  | "ARTIKEL"
  | "LAPORAN";

export type StaticMenuLinkCatalogItem = {
  id: string | null;
  key: StaticMenuLinkKey;
  defaultLabel: string;
  label: string;
  customLabel: string | null;
  href: string;
  originalLocation: "PRODUCTS" | "ARTIKEL" | "LAPORAN";
  originalOrder: number;
  groupId: string | null;
  headerPosition: HeaderMenuPosition | null;
  order: number;
};

export type StaticMenuLinkNode = StaticMenuLinkCatalogItem & {
  id: string;
  label: string;
  customLabel: string | null;
  order: number;
};

export type ExternalMenuLinkNode = {
  id: string;
  label: string;
  href: string;
  order: number;
};

export type PageNode = {
  id: string;
  title: string;
  slug: string | null;
  isMenuGroup: boolean;
  headerPosition: HeaderMenuPosition | null;
  order: number;
  parentId: string | null;
  updatedAt?: string;
  noindex?: boolean;
  children?: { id: string; title: string; slug: string | null; order: number; noindex?: boolean }[];
  staticLinks?: StaticMenuLinkNode[];
  externalLinks?: ExternalMenuLinkNode[];
};

export type PublishedNavigation = {
  pages: PageNode[];
  staticLinksCatalog: StaticMenuLinkCatalogItem[];
  assignedStaticLinkKeys: StaticMenuLinkKey[];
  productCategories: Pick<ProductCategory, "id" | "name" | "slug" | "order">[];
};

export type PageDetail = {
  id: string;
  title: string;
  slug: string;
  content: string;
  layoutData: HydratedPageLayoutData | null;
  metaTitle: string | null;
  metaDescription: string | null;
  featuredImage: Media | null;
  ogImage?: Media | null;
  updatedAt?: string;
  noindex?: boolean;
  parent: { id: string; title: string; slug: string | null } | null;
  children: { id: string; title: string; slug: string }[];
};

export type Product = {
  id: string;
  type: ProductCategorySpecialType | null;
  categoryId: string;
  category: ProductCategory;
  name: string;
  slug: string;
  summary: string | null;
  content: string;
  interestRate: string | null;
  interestNote: string | null;
  minimumAmount: string | null;
  adminFee: string | null;
  tenorMonthsMin: number | null;
  tenorMonthsMax: number | null;
  requirements: { id: string; text: string; order: number }[];
  benefits: { id: string; text: string; order: number }[];
  /** Baris spesifikasi bebas (label dan nilai teks). */
  specs?: { id: string; label: string; value: string; order: number }[];
  /** Tabel bunga: menurut tenor (bulan) atau menurut saldo (rupiah). Kosong bila bunga tunggal. */
  rates?: { id: string; fromValue: string; toValue: string | null; rate: string; order: number }[];
  rateUnit?: ProductRateUnit | null;
  rateKind?: ProductRateKind | null;
  amountMax?: string | null;
  /** Metode kalkulator per produk. null = tanpa kalkulator. */
  calcMethod?: ProductCalcMethod | null;
  featuredImage: Media | null;
};

export type ProductRateUnit = "PER_TAHUN" | "PER_BULAN";
export type ProductRateKind = "TENOR" | "SALDO";
export type ProductCalcMethod =
  | "TABUNGAN_MAJEMUK"
  | "DEPOSITO_SEDERHANA"
  | "KREDIT_FLAT"
  | "KREDIT_ANUITAS"
  | "KREDIT_FLAT_ANUITAS";

export type ProductCategorySpecialType = "TABUNGAN" | "DEPOSITO" | "KREDIT";

export type ProductCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  order: number;
  specialType: ProductCategorySpecialType | null;
  image?: Media | null;
  imageFocalX?: number;
  imageFocalY?: number;
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImage?: Media | null;
  createdAt?: string;
  updatedAt?: string;
  _count?: { products: number };
};

export type ProductCategoryWithCount = ProductCategory & {
  _count: { products: number };
};

export type DocumentItem = {
  id: string;
  title: string;
  categoryId: string;
  category: {
    id: string;
    name: string;
    slug: string;
    order: number;
  };
  coverImage: Pick<Media, "storedName" | "alt"> | null;
  year: number;
  filename: string;
  size: number;
  createdAt: string;
};

export type SliderItem = {
  id: string;
  title: string | null;
  subtitle: string | null;
  description?: string | null;
  linkUrl: string | null;
  linkText: string | null;
  order: number;
  isActive: boolean;
  image: Media;
  mobileImage?: Media | null;
};

export type AnnouncementItem = {
  id: string;
  title: string;
  summary: string;
  body: string | null;
  level: "CRITICAL" | "IMPORTANT" | "INFO";
  popup: boolean;
  imageOnly: boolean;
  linkUrl: string | null;
  linkText: string | null;
  endsAt: string | null;
  image: {
    storedName: string;
    width: number | null;
    height: number | null;
    alt: string;
  } | null;
};

const configuredApiUrl = process.env.API_URL ?? "http://localhost:3000/api";
const trimmedApiUrl = configuredApiUrl.replace(/\/+$/, "");
const API_URL = /\/api$/i.test(trimmedApiUrl)
  ? trimmedApiUrl
  : `${trimmedApiUrl}/api`;
// Browser-visible media URLs must use the public API host. `API_URL` is server-only,
// so client components would otherwise fall back to localhost in their bundle.
const configuredPublicApiUrl = process.env.NEXT_PUBLIC_API_URL ?? configuredApiUrl;
const trimmedPublicApiUrl = configuredPublicApiUrl.replace(/\/+$/, "");
const PUBLIC_API_URL = /\/api$/i.test(trimmedPublicApiUrl)
  ? trimmedPublicApiUrl
  : `${trimmedPublicApiUrl}/api`;
const MEDIA_BASE = PUBLIC_API_URL.replace(/\/api$/i, "");

export function mediaUrl(
  media: Pick<Media, "storedName">,
  size?: "thumb" | "medium" | "large",
): string {
  const suffix = size ? `-${size}` : "";
  return `${MEDIA_BASE}/uploads/${media.storedName}${suffix}.webp`;
}

export function pagePdfAssetUrl(
  assetId: string,
  action: "preview" | "download" = "preview",
): string {
  return (
    PUBLIC_API_URL +
    "/page-assets/pdf/" +
    encodeURIComponent(assetId) +
    "/" +
    action
  );
}

async function fetchJson<T>(path: string): Promise<T | null> {
  try {
    const requestOptions: RequestInit & { next: { revalidate: number } } = {
      next: { revalidate: 60 },
    };
    const res = await fetch(`${API_URL}${path}`, requestOptions);

    if (!res.ok) return null;

    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function fetchJsonNoCache<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      cache: "no-store",
    });

    if (!res.ok) return null;

    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function getPostByPreviewToken(token: string) {
  return fetchJsonNoCache<Post>(`/posts/preview/${token}`);
}

export function getPublishedPosts(kategori?: string) {
  const qs = kategori ? `?kategori=${encodeURIComponent(kategori)}` : "";
  return fetchJson<Post[]>(`/posts/published${qs}`);
}

export function getPublishedPostSummaries(kategori?: string) {
  const qs = kategori ? `?kategori=${encodeURIComponent(kategori)}` : "";
  return fetchJson<PublishedPostSummary[]>(`/posts/published-summary${qs}`);
}

export function getRelatedPosts(postId: string) {
  return fetchJson<Post[]>(`/posts/${postId}/related`);
}

export function getPostBySlug(slug: string) {
  return fetchJson<Post>(`/posts/slug/${slug}`);
}

export function getPublishedPages() {
  return fetchJson<PageNode[]>("/pages/published");
}

export function getPublishedNavigation() {
  return fetchJson<PublishedNavigation>("/pages/published-navigation");
}

export function getPageBySlug(slug: string) {
  return fetchJson<PageDetail>(`/pages/slug/${slug}`);
}

export function getPublishedProducts() {
  return fetchJson<Record<string, Product[]>>("/products/published");
}

export function getProductCategories() {
  return fetchJson<ProductCategory[]>("/product-categories");
}

export function getProductCategoryBySlug(slug: string) {
  return fetchJson<ProductCategoryWithCount>(`/product-categories/slug/${encodeURIComponent(slug)}`);
}

export type SiteSettings = {
  defaultOgImage: Media | null;
  siteDescription: string | null;
};

export function getSiteSettings() {
  return fetchJson<SiteSettings>("/site-settings");
}

export function getProductBySlug(slug: string) {
  return fetchJson<Product>(`/products/slug/${slug}`);
}

export function getPublishedDocuments() {
  return fetchJson<{ year: number; documents: DocumentItem[] }[]>(
    "/documents/published",
  );
}

export function getPublishedDocumentArchive() {
  return fetchJson<PublishedDocumentArchive>("/documents/published/archive");
}

export function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function getActiveAnnouncements() {
  return (await fetchJson<AnnouncementItem[]>("/announcements/active")) ?? [];
}

export function getActiveSliders() {
  return fetchJson<SliderItem[]>("/sliders/active");
}

export function getCategories() {
  return fetchJson<Category[]>("/categories");
}

export function getCategoryBySlug(slug: string) {
  return fetchJson<Category>(`/categories/slug/${slug}`);
}

export function searchPosts(params: {
  q?: string;
  kategori?: string;
  page?: number;
  limit?: number;
  firstPageSize?: number;
}) {
  const qs = new URLSearchParams();

  if (params.q) qs.set("q", params.q);
  if (params.kategori) qs.set("kategori", params.kategori);
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  if (params.limit) qs.set("limit", String(params.limit));
  if (params.firstPageSize) {
    qs.set("firstPageSize", String(params.firstPageSize));
  }

  const query = qs.toString();
  return fetchJson<Paginated<Post>>(`/posts/search${query ? `?${query}` : ""}`);
}

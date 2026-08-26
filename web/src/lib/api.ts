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
  content: string;
  publishedAt: string | null;
  author: { id: string; name: string };
  featuredImage: Media | null;
  gallery?: { order: number; media: Media }[];
  category: { id: string; name: string; slug: string } | null;
};

export type PageNode = {
  id: string;
  title: string;
  slug: string;
  children?: { id: string; title: string; slug: string }[];
};

export type PageDetail = {
  id: string;
  title: string;
  slug: string;
  content: string;
  metaTitle: string | null;
  metaDescription: string | null;
  featuredImage: Media | null;
  parent: { id: string; title: string; slug: string } | null;
  children: { id: string; title: string; slug: string }[];
};

export type Product = {
  id: string;
  type: "TABUNGAN" | "DEPOSITO" | "KREDIT";
  name: string;
  slug: string;
  summary: string | null;
  content: string;
  featuredImage: Media | null;
};

export type DocumentItem = {
  id: string;
  title: string;
  category: string;
  year: number;
  filename: string;
  size: number;
};

export type SliderItem = {
  id: string;
  title: string | null;
  subtitle: string | null;
  linkUrl: string | null;
  linkText: string | null;
  order: number;
  isActive: boolean;
  image: Media;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
};

const API_URL = process.env.API_URL ?? "http://localhost:3000/api";
const MEDIA_BASE = API_URL.replace("/api", "");

export function mediaUrl(
  media: Media,
  size?: "thumb" | "medium" | "large",
): string {
  const suffix = size ? `-${size}` : "";
  return `${MEDIA_BASE}/uploads/${media.storedName}${suffix}.webp`;
}

async function fetchJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      next: { revalidate: 60 },
    });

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

export function getPostBySlug(slug: string) {
  return fetchJson<Post>(`/posts/slug/${slug}`);
}

export function getPublishedPages() {
  return fetchJson<PageNode[]>("/pages/published");
}

export function getPageBySlug(slug: string) {
  return fetchJson<PageDetail>(`/pages/slug/${slug}`);
}

export function getPublishedProducts() {
  return fetchJson<Record<string, Product[]>>("/products/published");
}

export function getProductBySlug(slug: string) {
  return fetchJson<Product>(`/products/slug/${slug}`);
}

export function getPublishedDocuments() {
  return fetchJson<{ year: number; documents: DocumentItem[] }[]>(
    "/documents/published",
  );
}

export function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getActiveSliders() {
  return fetchJson<SliderItem[]>("/sliders/active");
}

export function getCategories() {
  return fetchJson<Category[]>("/categories");
}

import type { MetadataRoute } from "next";
import {
  getPublishedPostSummaries,
  getCategories,
  getProductCategories,
  getPublishedPages,
} from "@/lib/api";
import { AWARDS_CATEGORY_SLUG } from "@/lib/article-data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001";

  const [posts, categories, productCategories, cmsPages] = await Promise.all([
    getPublishedPostSummaries(),
    getCategories(),
    getProductCategories(),
    getPublishedPages(),
  ]);

  const halamanTetap = [
    "",
    "/artikel",
    "/penghargaan",
    "/profil",
    "/laporan",
  ].map(
    (path) => ({
      url: `${base}${path}`,
      changeFrequency: "monthly" as const,
      priority: path === "" ? 1 : 0.7,
    }),
  );

  const halamanKategori = (categories ?? [])
    .filter((c) => c.slug !== AWARDS_CATEGORY_SLUG)
    .map((c) => ({
    url: `${base}/artikel/kategori/${c.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.6,
    }));

  // Artikel bertanda noindex tidak dimasukkan ke sitemap. lastModified memakai waktu
  // perubahan terbit yang sebenarnya, bukan waktu pembuatan sitemap.
  const halamanArtikel = (posts ?? []).filter((post) => !post.noindex).map((post) => ({
    url: `${base}/artikel/${post.slug}`,
    lastModified: post.updatedAt
      ? new Date(post.updatedAt)
      : post.publishedAt
        ? new Date(post.publishedAt)
        : undefined,
    changeFrequency: "yearly" as const,
    priority: 0.6,
  }));

  const halamanKategoriProduk = (productCategories ?? []).map((category) => ({
    url: `${base}/produk/${category.slug}`,
    lastModified: category.updatedAt ? new Date(category.updatedAt) : new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  // Halaman dari page builder (termasuk anak halaman). Slug yang sudah ada di halaman tetap dilewati.
  const sudahAda = new Set(halamanTetap.map((halaman) => halaman.url));
  const halamanCms = (cmsPages ?? [])
    .flatMap((page) => [
      ...(page.noindex ? [] : [page.slug]),
      ...(page.children ?? []).filter((child) => !child.noindex).map((child) => child.slug),
    ])
    .filter((slug): slug is string => Boolean(slug))
    .map((slug) => `${base}/${slug}`)
    .filter((url, index, semua) => !sudahAda.has(url) && semua.indexOf(url) === index)
    .map((url) => ({
      url,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    }));

  return [
    ...halamanTetap,
    ...halamanCms,
    ...halamanKategori,
    ...halamanKategoriProduk,
    ...halamanArtikel,
  ];
}

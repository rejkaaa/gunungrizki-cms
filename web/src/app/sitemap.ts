import type { MetadataRoute } from "next";
import {
  getPublishedPosts,
  getCategories,
  getPublishedProducts,
  getProductCategories,
} from "@/lib/api";
import { AWARDS_CATEGORY_SLUG } from "@/lib/article-data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001";

  const [posts, categories, groupedProducts, productCategories] = await Promise.all([
    getPublishedPosts(),
    getCategories(),
    getPublishedProducts(),
    getProductCategories(),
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
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: path === "" ? 1 : 0.7,
    }),
  );

  const halamanKategori = (categories ?? [])
    .filter((c) => c.slug !== AWARDS_CATEGORY_SLUG)
    .map((c) => ({
    url: `${base}/artikel/kategori/${c.slug}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: 0.6,
    }));

  const halamanArtikel = (posts ?? []).map((post) => ({
    url: `${base}/artikel/${post.slug}`,
    lastModified: post.publishedAt ? new Date(post.publishedAt) : new Date(),
    changeFrequency: "yearly" as const,
    priority: 0.6,
  }));

  const halamanKategoriProduk = (productCategories ?? []).map((category) => ({
    url: `${base}/produk/${category.slug}`,
    lastModified: category.updatedAt ? new Date(category.updatedAt) : new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  const products = Object.values(groupedProducts ?? {}).flat();

  const halamanProduk = products.map((product) => ({
    url: `${base}/produk/${product.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [
    ...halamanTetap,
    ...halamanKategori,
    ...halamanKategoriProduk,
    ...halamanProduk,
    ...halamanArtikel,
  ];
}

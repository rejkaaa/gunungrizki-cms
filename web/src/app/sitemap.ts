import type { MetadataRoute } from "next";
import {
  getPublishedPosts,
  getCategories,
  getPublishedProducts,
} from "@/lib/api";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001";

  const [posts, categories, groupedProducts] = await Promise.all([
    getPublishedPosts(),
    getCategories(),
    getPublishedProducts(),
  ]);

  const halamanTetap = [
    "",
    "/artikel",
    "/produk/deposito",
    "/produk/kredit",
    "/produk/tabungan",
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

  const halamanKategori = (categories ?? []).map((c) => ({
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
    ...halamanProduk,
    ...halamanArtikel,
  ];
}

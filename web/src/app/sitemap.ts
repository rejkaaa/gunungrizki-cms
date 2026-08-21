import type { MetadataRoute } from "next";
import { getPublishedPosts } from "@/lib/api";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001";
  const posts = await getPublishedPosts();

  const halamanTetap = ["", "/artikel", "/produk", "/profil", "/laporan"].map(
    (path) => ({
      url: `${base}${path}`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: path === "" ? 1 : 0.7,
    }),
  );

  const halamanArtikel = (posts ?? []).map((post) => ({
    url: `${base}/artikel/${post.slug}`,
    lastModified: post.publishedAt ? new Date(post.publishedAt) : new Date(),
    changeFrequency: "yearly" as const,
    priority: 0.6,
  }));

  return [...halamanTetap, ...halamanArtikel];
}

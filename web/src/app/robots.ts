import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001";

  return {
    // /pratinjau/ sengaja tidak di-Disallow: halaman itu memakai noindex, dan Google hanya
    // bisa membaca noindex bila halamannya boleh diakses.
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${base}/sitemap.xml`,
  };
}

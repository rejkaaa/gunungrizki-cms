import type { Metadata } from "next";
import { getSiteSettings, mediaUrl, type Media } from "@/lib/api";

/**
 * Gambar bagikan (Open Graph): pakai gambar milik halaman bila ada,
 * jika tidak pakai gambar bawaan situs dari Pengaturan SEO. Kosong bila keduanya tidak ada.
 */
export async function shareImages(
  ...candidates: (Pick<Media, "storedName"> | null | undefined)[]
): Promise<{ url: string }[]> {
  const own = candidates.find(Boolean);
  if (own) return [{ url: mediaUrl(own, "large") }];
  const settings = await getSiteSettings();
  return settings?.defaultOgImage
    ? [{ url: mediaUrl(settings.defaultOgImage, "large") }]
    : [];
}

/**
 * Metadata lengkap untuk satu halaman: canonical, Open Graph dan Twitter ditulis utuh
 * karena Next.js mengganti (bukan menggabung) objek openGraph milik layout.
 */
export async function pageMetadata(options: {
  title: string;
  description?: string;
  /** Alamat kanonik di dalam situs, contoh "/artikel". */
  path: string;
  image?: Pick<Media, "storedName"> | null;
  noindex?: boolean;
}): Promise<Metadata> {
  const images = await shareImages(options.image);
  return {
    title: options.title,
    ...(options.description ? { description: options.description } : {}),
    alternates: { canonical: options.path },
    openGraph: { title: options.title, description: options.description, images },
    twitter: {
      card: images.length ? "summary_large_image" : "summary",
      title: options.title,
      description: options.description,
      images: images.map((item) => item.url),
    },
    ...(options.noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

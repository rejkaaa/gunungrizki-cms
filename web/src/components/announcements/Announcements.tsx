import { getActiveAnnouncements, mediaUrl } from "@/lib/api";
import AnnouncementCenter, { type AnnouncementView } from "./AnnouncementCenter";

/** Jalur internal atau https saja; selain itu tautan dibuang. */
function safeHref(value: string | null) {
  const url = (value ?? "").trim();
  if (!url || url.includes("\\")) return null;
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  return /^https:\/\//i.test(url) ? url : null;
}

/** Mengambil pengumuman yang sedang tayang, lalu menyerahkannya ke komponen klien. */
export default async function Announcements() {
  const items = await getActiveAnnouncements();
  if (items.length === 0) return null;

  const views: AnnouncementView[] = items.map((item) => ({
    id: item.id,
    title: item.title,
    summary: item.summary,
    body: item.body,
    level: item.level,
    popup: item.popup,
    imageOnly: item.imageOnly && !!item.image && item.level !== "CRITICAL",
    href: safeHref(item.linkUrl),
    linkText: item.linkText?.trim() || "Selengkapnya",
    image: item.image
      ? {
          src: mediaUrl(item.image, "large"),
          thumb: mediaUrl(item.image, "thumb"),
          width: item.image.width ?? 800,
          height: item.image.height ?? 1000,
          alt: item.image.alt,
        }
      : null,
  }));

  return <AnnouncementCenter items={views} />;
}

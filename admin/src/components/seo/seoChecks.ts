import type { Media } from "@/features/posts/usePosts";

export type SeoStatus = "ok" | "warn" | "bad";
type Status = SeoStatus;
export type SeoItem = { status: Status; label: string; hint?: string };

export type SeoCheckInput = Props;
type Props = {
  title: string;
  metaTitle: string;
  metaDescription: string;
  /** Ringkasan (artikel). Dipakai bila deskripsi Google kosong. */
  excerpt?: string;
  /** HTML isi. Hilangkan bila tidak relevan (mis. halaman berbasis kanvas). */
  contentHtml?: string;
  /** Panjang minimal isi dalam kata; hanya dipakai bila contentHtml diberikan. */
  minWords?: number;
  slug?: string;
  featuredImage?: Media | null;
  ogImage?: Media | null;
};

function plainText(html: string) {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function countImagesWithoutAlt(html: string) {
  const tags = html.match(/<img\b[^>]*>/gi) ?? [];
  return tags.filter((tag) => !/\balt\s*=\s*"[^"]+"/i.test(tag) && !/\balt\s*=\s*'[^']+'/i.test(tag)).length;
}

/**
 * Pemeriksaan bersifat saran. Google tidak punya batas panjang judul/deskripsi
 * dan tidak menilai jumlah kata; angka di bawah hanya patokan agar hasil
 * pencarian dan kartu bagikan tidak terpotong.
 */
export function buildSeoChecks(p: Props): SeoItem[] {
  const items: SeoItem[] = [];
  const effTitle = (p.metaTitle || p.title).trim();
  const effDesc = (p.metaDescription || p.excerpt || "").trim();

  if (!effTitle) {
    items.push({ status: "bad", label: "Title is empty" });
  } else if (effTitle.length > 60) {
    items.push({
      status: "warn",
      label: `Title is fairly long (${effTitle.length} characters)`,
      hint: "Google memotong judul sesuai lebar layar; ±60 karakter biasanya masih utuh. Bukan aturan resmi.",
    });
  } else {
    items.push({ status: "ok", label: `Title set (${effTitle.length} characters)` });
  }

  if (!effDesc) {
    items.push({
      status: "bad",
      label: "Description is empty",
      hint: "Tanpa deskripsi, Google memilih potongan teks sendiri.",
    });
  } else if (effDesc.length > 160) {
    items.push({
      status: "warn",
      label: `Description is fairly long (${effDesc.length} characters)`,
      hint: "Bagian akhir bisa terpotong di hasil pencarian; ±160 karakter patokan umum, bukan aturan resmi.",
    });
  } else {
    items.push({ status: "ok", label: `Description set (${effDesc.length} characters)` });
  }

  if (p.slug !== undefined) {
    if (!p.slug) {
      items.push({ status: "warn", label: "Slug will be generated from the title" });
    } else if (p.slug.length > 75) {
      items.push({ status: "warn", label: "Slug is long", hint: "Persingkat agar mudah dibaca dan dibagikan." });
    } else {
      items.push({ status: "ok", label: "Slug is short" });
    }
  }

  // Gambar bagikan: hanya dinilai bila editor memilih gambar sosial khusus.
  if (p.ogImage) {
    items.push({ status: "ok", label: "Social image selected" });
    const { width, height } = p.ogImage;
    if (width && height && (width < 1200 || width / height < 1.5 || width / height > 2.3)) {
      items.push({
        status: "warn",
        label: "Share image may be cropped or small",
        hint: "Disarankan 1200×630 px (rasio ±1,91:1) agar tampil utuh di WhatsApp dan Facebook.",
      });
    }
  } else if (p.featuredImage) {
    items.push({ status: "ok", label: "Share image uses the featured image" });
  } else {
    items.push({
      status: "warn",
      label: "No image to share yet",
      hint: "Tautan akan memakai gambar bawaan situs bila sudah diatur.",
    });
  }

  const img = p.ogImage ?? p.featuredImage;
  if (img) {
    items.push(
      img.alt?.trim()
        ? { status: "ok", label: "Image has alt text" }
        : {
            status: "warn",
            label: "Image is missing alt text",
            hint: "Isi di menu Media agar terbaca pembaca layar dan mesin pencari.",
          },
    );
  }

  if (p.contentHtml !== undefined) {
    const words = plainText(p.contentHtml).split(" ").filter(Boolean).length;
    const min = p.minWords ?? 100;
    items.push(
      words >= min
        ? { status: "ok", label: `Content length is fine (${words} words)` }
        : {
            status: "warn",
            label: `Content is very short (${words} words)`,
            hint: "Google tidak menetapkan jumlah kata; isi singkat hanya sulit dipahami bila topiknya luas.",
          },
    );
    const missingAlt = countImagesWithoutAlt(p.contentHtml);
    if (missingAlt > 0) {
      items.push({
        status: "warn",
        label: `${missingAlt} image(s) in the content missing alt text`,
        hint: "Beri deskripsi singkat; biarkan kosong hanya untuk gambar hiasan.",
      });
    }
  }

  return items;
}

const ORDER: Record<Status, number> = { bad: 0, warn: 1, ok: 2 };

export type SeoSummary = {
  fix: SeoItem[];
  ok: SeoItem[];
  total: number;
  pct: number;
  tone: "good" | "warn" | "bad";
  label: string;
};

export function summarizeSeo(all: SeoItem[]): SeoSummary {
  const items = [...all].sort((a, b) => ORDER[a.status] - ORDER[b.status]);
  const ok = items.filter((i) => i.status === "ok");
  const fix = items.filter((i) => i.status !== "ok");
  const pct = items.length ? Math.round((ok.length / items.length) * 100) : 0;
  const tone = fix.some((i) => i.status === "bad") ? "bad" : fix.length ? "warn" : "good";
  const label = tone === "good" ? "Looks good" : tone === "warn" ? "Almost there" : "Needs work";
  return { fix, ok, total: items.length, pct, tone, label };
}


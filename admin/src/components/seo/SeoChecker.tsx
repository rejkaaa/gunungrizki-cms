import { CheckCircle2, CircleAlert, TriangleAlert } from "lucide-react";
import type { Media } from "@/features/posts/usePosts";
import css from "./Seo.module.css";

type Status = "ok" | "warn" | "bad";
type Item = { status: Status; label: string; hint?: string };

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

function buildSeoChecks(p: Props): Item[] {
  const items: Item[] = [];
  const effTitle = (p.metaTitle || p.title).trim();
  const effDesc = (p.metaDescription || p.excerpt || "").trim();

  if (!effTitle) {
    items.push({ status: "bad", label: "Judul belum diisi" });
  } else if (effTitle.length < 30) {
    items.push({
      status: "warn",
      label: `Judul Google terlalu pendek (${effTitle.length} karakter)`,
      hint: "Idealnya 30–60 karakter agar menjelaskan isi.",
    });
  } else if (effTitle.length > 60) {
    items.push({
      status: "warn",
      label: `Judul Google mungkin terpotong (${effTitle.length} karakter)`,
      hint: "Usahakan maksimal 60 karakter.",
    });
  } else {
    items.push({ status: "ok", label: `Panjang judul Google baik (${effTitle.length} karakter)` });
  }

  if (!effDesc) {
    items.push({
      status: "bad",
      label: "Deskripsi Google belum diisi",
      hint: "Tanpa deskripsi, Google memilih potongan teks sendiri.",
    });
  } else if (effDesc.length < 70) {
    items.push({
      status: "warn",
      label: `Deskripsi terlalu pendek (${effDesc.length} karakter)`,
      hint: "Idealnya 70–160 karakter.",
    });
  } else if (effDesc.length > 160) {
    items.push({
      status: "warn",
      label: `Deskripsi mungkin terpotong (${effDesc.length} karakter)`,
      hint: "Usahakan maksimal 160 karakter.",
    });
  } else {
    items.push({ status: "ok", label: `Panjang deskripsi baik (${effDesc.length} karakter)` });
  }

  if (p.slug !== undefined) {
    if (!p.slug) {
      items.push({ status: "warn", label: "Alamat (slug) akan dibuat otomatis dari judul" });
    } else if (p.slug.length > 75) {
      items.push({ status: "warn", label: "Alamat (slug) terlalu panjang", hint: "Persingkat agar mudah dibagikan." });
    } else {
      items.push({ status: "ok", label: "Alamat (slug) singkat dan jelas" });
    }
  }

  if (p.ogImage) {
    items.push({ status: "ok", label: "Gambar media sosial sudah dipilih" });
  } else if (p.featuredImage) {
    items.push({ status: "ok", label: "Gambar media sosial memakai gambar utama" });
  } else {
    items.push({
      status: "warn",
      label: "Belum ada gambar untuk dibagikan",
      hint: "Tautan di WhatsApp/Facebook akan memakai gambar bawaan situs.",
    });
  }

  const img = p.ogImage ?? p.featuredImage;
  if (img) {
    if (!img.alt?.trim()) {
      items.push({
        status: "warn",
        label: "Gambar belum punya teks alternatif (alt)",
        hint: "Isi di menu Aset media agar terbaca pembaca layar dan mesin pencari.",
      });
    } else {
      items.push({ status: "ok", label: "Gambar punya teks alternatif" });
    }
    if (img.width && img.height && (img.width < 1200 || img.width / img.height < 1.2 || img.width / img.height > 2.2)) {
      items.push({
        status: "warn",
        label: "Ukuran gambar kurang ideal untuk dibagikan",
        hint: "Disarankan lebar ≥ 1200 px dengan rasio sekitar 1,91:1 (1200×630).",
      });
    }
  }

  if (p.contentHtml !== undefined) {
    const words = plainText(p.contentHtml).split(" ").filter(Boolean).length;
    const min = p.minWords ?? 300;
    items.push(
      words >= min
        ? { status: "ok", label: `Isi cukup panjang (${words} kata)` }
        : {
            status: "warn",
            label: `Isi masih pendek (${words} kata)`,
            hint: `Disarankan minimal ${min} kata.`,
          },
    );
  }

  return items;
}

const ICON = {
  ok: <CheckCircle2 size={16} color="#37745d" aria-hidden />,
  warn: <TriangleAlert size={16} color="#a87a1e" aria-hidden />,
  bad: <CircleAlert size={16} color="#8c3636" aria-hidden />,
};
const STATUS_TEXT = { ok: "Baik", warn: "Perlu perhatian", bad: "Perlu diperbaiki" };
const ORDER: Record<Status, number> = { bad: 0, warn: 1, ok: 2 };

export function SeoChecker(props: Props) {
  const items = buildSeoChecks(props).sort((a, b) => ORDER[a.status] - ORDER[b.status]);
  const good = items.filter((i) => i.status === "ok").length;
  const pct = Math.round((good / items.length) * 100);
  const tone = pct >= 80 ? css.scoreGood : pct >= 50 ? css.scoreFair : "";
  const summary =
    pct >= 80 ? "SEO sudah baik" : pct >= 50 ? "Hampir siap, ada yang bisa diperbaiki" : "Perlu dilengkapi";

  return (
    <section className={css.checker} aria-label="Pemeriksa SEO">
      <div className={css.checkerHead}>
        <div className={`${css.score} ${tone}`} style={{ "--pct": pct } as React.CSSProperties} aria-hidden>
          <span>{good}/{items.length}</span>
        </div>
        <div>
          <h3 className={css.checkerTitle}>{summary}</h3>
          <p className={css.checkerSub}>{good} dari {items.length} pemeriksaan terpenuhi</p>
        </div>
      </div>
      <ul className={css.list}>
        {items.map((item) => (
          <li key={item.label} className={`${css.item} ${css[item.status]}`}>
            {ICON[item.status]}
            <span>
              <span className={css.srOnly}>{STATUS_TEXT[item.status]}: </span>
              {item.label}
              {item.hint && <small className={css.hint}>{item.hint}</small>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

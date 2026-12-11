import { FeaturedImagePicker } from "@/components/media/FeaturedImagePicker";
import type { Media } from "@/features/posts/usePosts";
import { NoindexToggle } from "./NoindexToggle";
import { SeoChecklist } from "./SeoChecker";
import { buildSeoChecks, summarizeSeo } from "./seoChecks";
import { SeoPreview } from "./SeoPreview";
import { useState } from "react";
import { ImageIcon } from "lucide-react";
import css from "./Seo.module.css";

type Props = {
  /** Contoh: "gunungrizki.co.id › artikel › slug" */
  breadcrumb: string;
  /** Judul konten; dipakai bila judul Google kosong. */
  title: string;
  slug?: string;
  /** Ringkasan/deskripsi konten; dipakai bila deskripsi Google kosong. */
  fallbackDescription?: string;
  contentHtml?: string;
  featuredImage?: Media | null;

  metaTitle: string;
  metaDescription: string;
  ogImage: Media | null;
  onMetaTitleChange: (value: string) => void;
  onMetaDescriptionChange: (value: string) => void;
  onOgImageChange: (value: Media | null) => void;

  /** Pilihan noindex; tampil bila onNoindexChange diberikan. */
  noindex?: boolean;
  onNoindexChange?: (value: boolean) => void;
  /** Sembunyikan pemilih gambar bila editor sudah punya panel gambar sosial sendiri. */
  hideOgPicker?: boolean;

  maxTitle?: number;
  maxDescription?: number;
  titlePlaceholder?: string;
  descriptionPlaceholder?: string;
  idPrefix: string;
  /** Satu kolom (untuk panel sempit seperti dialog pengaturan). */
  stacked?: boolean;
};

function Counter({ length, max, soft }: { length: number; max: number; soft: number }) {
  return (
    <span className={`${css.counter} ${length > soft ? css.counterWarn : ""}`}>
      {length}/{max}
    </span>
  );
}

function Meter({ length, max, soft }: { length: number; max: number; soft: number }) {
  return (
    <span className={css.meter} aria-hidden>
      <i className={length > soft ? css.meterWarn : ""} style={{ width: `${Math.min(100, (length / max) * 100)}%` }} />
    </span>
  );
}

/**
 * Panel SEO yang sama untuk artikel, halaman, dan kategori:
 * ringkasan skor, isian + pratinjau langsung, pemeriksaan, lalu visibilitas.
 */
export function SeoPanel(props: Props) {
  const [open, setOpen] = useState(true);
  const maxTitle = props.maxTitle ?? 70;
  const maxDescription = props.maxDescription ?? 160;
  const effTitle = props.metaTitle || props.title || "Title";
  const effDescription =
    props.metaDescription || props.fallbackDescription || "Tanpa deskripsi, Google memilih potongan teks sendiri.";
  const noindex = props.noindex ?? false;

  const checks = buildSeoChecks({
    title: props.title,
    metaTitle: props.metaTitle,
    metaDescription: props.metaDescription,
    excerpt: props.fallbackDescription,
    contentHtml: props.contentHtml,
    slug: props.slug,
    featuredImage: props.featuredImage,
    ogImage: props.ogImage,
  });
  if (noindex) {
    checks.unshift({
      status: "bad",
      label: "Hidden from search results",
      hint: "Halaman ini tidak akan muncul di Google selama noindex aktif.",
    });
  }
  const summary = summarizeSeo(checks);
  const okCount = summary.ok.length;
  const image = props.ogImage ?? props.featuredImage ?? null;

  return (
    <section className={css.panel} aria-label="SEO">
      <div className={css.head}>
        <div
          className={`${css.ring} ${css[`ring_${summary.tone}`]}`}
          style={{ "--pct": summary.pct } as React.CSSProperties}
          aria-hidden
        >
          <span>
            {okCount}/{summary.total}
          </span>
        </div>
        <div className={css.headText}>
          <h2 className={css.headTitle}>
            SEO <span className={`${css.pill} ${css[`pill_${summary.tone}`]}`}>{summary.label}</span>
          </h2>
          <p className={css.headSub}>
            {summary.fix.length
              ? `${summary.fix.length} hal perlu diperiksa sebelum publish.`
              : "Semua pemeriksaan lolos."}
          </p>
        </div>
        <button type="button" className={css.toggle} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "Hide details" : "Show details"}
        </button>
      </div>

      {open && (
        <>
          <div className={`${css.body} ${props.stacked ? css.bodyStacked : ""}`}>
            <div className={css.col}>
              <h3 className={css.secTitle}>Search appearance</h3>
              <div className={css.field}>
                <div className={css.labelRow}>
                  <label className={css.label} htmlFor={`${props.idPrefix}-meta-title`}>
                    Google title
                  </label>
                  <Counter length={props.metaTitle.length} max={maxTitle} soft={Math.min(55, maxTitle)} />
                </div>
                <input
                  id={`${props.idPrefix}-meta-title`}
                  className={css.input}
                  value={props.metaTitle}
                  maxLength={maxTitle}
                  placeholder={props.titlePlaceholder ?? props.title}
                  onChange={(event) => props.onMetaTitleChange(event.target.value)}
                />
                <Meter length={props.metaTitle.length} max={maxTitle} soft={Math.min(55, maxTitle)} />
                <p className={css.helper}>
                  Kosong = memakai judul konten.{" "}
                  {props.title && props.metaTitle !== props.title.slice(0, maxTitle) && (
                    <button
                      type="button"
                      className={css.linkBtn}
                      onClick={() => props.onMetaTitleChange(props.title.slice(0, maxTitle))}
                    >
                      Pakai judul konten
                    </button>
                  )}
                </p>
              </div>
              <div className={css.field}>
                <div className={css.labelRow}>
                  <label className={css.label} htmlFor={`${props.idPrefix}-meta-description`}>
                    Google description
                  </label>
                  <Counter length={props.metaDescription.length} max={maxDescription} soft={145} />
                </div>
                <textarea
                  id={`${props.idPrefix}-meta-description`}
                  className={css.textarea}
                  rows={3}
                  value={props.metaDescription}
                  maxLength={maxDescription}
                  placeholder={props.descriptionPlaceholder ?? props.fallbackDescription}
                  onChange={(event) => props.onMetaDescriptionChange(event.target.value)}
                />
                <Meter length={props.metaDescription.length} max={maxDescription} soft={145} />
                <p className={css.helper}>Kosong = memakai ringkasan. Angka hanya patokan agar tidak terpotong.</p>
              </div>
              {!props.hideOgPicker && (
                <div className={css.field}>
                  <span className={css.label}>Social sharing image</span>
                  <FeaturedImagePicker value={props.ogImage} onChange={props.onOgImageChange} />
                  <p className={css.helper}>
                    Tampil saat tautan dibagikan. Kosong = gambar utama, lalu gambar bawaan situs. Disarankan 1200×630 px.
                  </p>
                </div>
              )}
              {props.hideOgPicker && (
                <p className={css.note}>
                  <ImageIcon size={15} aria-hidden /> Gambar bagikan diatur di panel “Social sharing image”.
                </p>
              )}
            </div>
            <div className={css.col}>
              <h3 className={css.secTitle}>Live preview</h3>
              <SeoPreview breadcrumb={props.breadcrumb} title={effTitle} description={effDescription} image={image} />
            </div>
          </div>
          <SeoChecklist summary={summary} />
          {props.onNoindexChange && <NoindexToggle checked={noindex} onChange={props.onNoindexChange} />}
        </>
      )}
    </section>
  );
}

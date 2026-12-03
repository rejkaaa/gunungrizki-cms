import type { CSSProperties } from "react";
import { CompanyHistoryMotion } from "./CompanyHistoryMotion";
import styles from "./CompanyHistory.module.css";

/**
 * Blok publik Sejarah Perusahaan (`company-history`). Server Component:
 * semua konten dirender sebagai markup server; hanya efek gulir (paralaks, progres,
 * indeks tahun) berada di `CompanyHistoryMotion` (client) dan boleh gagal tanpa merusak bacaan.
 *
 * Props dibaca defensif: data kosong/rusak tidak membuat error (blok tidak tampil).
 * Bentuk foto, warna blok, dan sisi kiri/kanan ditentukan indeks, bukan data.
 */

type MediaLike = { id?: string; storedName: string; alt?: string | null; [key: string]: unknown };
type Entry = {
  id: string;
  year: string;
  title: string;
  description: string;
  alt: string;
  media: MediaLike | null;
};

const PALETTE = ["#0b1b33", "#12301f", "#34190f", "#0c2431", "#2a1a33"] as const;
const SHAPES = ["arch", "circle", "round", "pill"] as const;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  Boolean(v) && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v : "");

/** Pengubah objek media -> URL gambar. Teruskan helper `mediaUrl()` proyek dari PageLayoutRenderer. */
export type MediaUrlResolver = (media: MediaLike) => string | null | undefined;

/** Cadangan bila resolver tidak diberikan; proyek memakai `storedName`, jadi SELALU teruskan resolver. */
function mediaSrc(media: MediaLike | null, resolve?: MediaUrlResolver): string | null {
  if (!media) return null;
  if (resolve) return resolve(media) || null;
  for (const key of ["url", "src", "publicUrl"]) {
    const v = media[key];
    if (typeof v === "string" && v) return v;
  }
  return null;
}

const paragraphs = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

function readEntries(props: Record<string, unknown>): Entry[] {
  const raw = Array.isArray(props.entries) ? props.entries : [];
  return raw
    .filter(isRecord)
    .map((e, i) => ({
      id: str(e.id) || `entry-${i}`,
      year: str(e.year).trim(),
      title: str(e.title).trim(),
      description: str(e.description).trim(),
      alt: str(e.alt).trim(),
      media: isRecord(e.media) ? (e.media as MediaLike) : null,
    }))
    .filter((e) => e.title || e.description);
}

export function companyHistoryHasRenderableEntries(props: Record<string, unknown>) {
  return readEntries(props).length > 0;
}

export function CompanyHistory({
  props,
  headingId,
  mediaUrl,
}: {
  props: Record<string, unknown>;
  headingId: string;
  mediaUrl?: MediaUrlResolver;
}) {
  const entries = readEntries(props);
  if (entries.length === 0) return null;

  const title = str(props.title).trim();
  const intro = paragraphs(str(props.description));
  const years = [...new Set(entries.map((e) => e.year).filter(Boolean))];

  return (
    <section className={styles.root} aria-labelledby={title ? headingId : undefined} aria-label={title ? undefined : "Sejarah perusahaan"}>
      {(title || intro.length > 0) && (
        <header className={styles.head}>
          {title && (
            <h2 id={headingId} className={styles.title}>
              {title}
            </h2>
          )}
          {intro.length > 0 && (
            <div className={styles.lead}>
              {intro.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          )}
        </header>
      )}

      <CompanyHistoryMotion years={years} signature={entries.map((e) => `${e.id}:${e.year}`).join("|")}>
        <ol className={styles.list} data-ch-list>
          {entries.map((entry, i) => {
            const src = mediaSrc(entry.media, mediaUrl);
            const alt = entry.alt || str(entry.media?.alt) || entry.title;
            return (
              <li
                key={entry.id}
                className={`${styles.item} ${i % 2 ? styles.right : ""}`}
                data-ch-item
                data-year={entry.year}
                style={{ "--c": PALETTE[i % PALETTE.length] } as CSSProperties}
              >
                {entry.year && (
                  <span className={styles.bigYear} aria-hidden="true">
                    {entry.year}
                  </span>
                )}
                <figure className={`${styles.shape} ${styles[SHAPES[i % SHAPES.length]]}`}>
                  {src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className={styles.img} src={src} alt={alt} loading="lazy" decoding="async" />
                  ) : null}
                </figure>
                <div className={styles.text}>
                  {entry.year && <p className={styles.no}>{entry.year}</p>}
                  {entry.title && <h3 className={styles.entryTitle}>{entry.title}</h3>}
                  {entry.description && (
                    <div className={styles.body}>
                      {paragraphs(entry.description).map((p, k) => (
                        <p key={k}>{p}</p>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </CompanyHistoryMotion>
    </section>
  );
}

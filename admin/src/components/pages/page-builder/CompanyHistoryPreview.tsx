import type { PageBlockProps } from "@/features/pages/page-layout";
import { readCompanyHistory } from "./company-history";
import styles from "./CompanyHistoryPreview.module.css";

/**
 * Preview ringkas di kanvas editor (`EditorBlock.tsx`). Sengaja sederhana:
 * hanya penanda yang mudah dipilih/drag/resize. Tampilan akurat ada di preview publik
 * (`PublicPagePreview`, memakai renderer web yang sama dengan website).
 * Tidak ada tombol/tautan di dalamnya, jadi tidak mengganggu gesture grid.
 */
export function CompanyHistoryPreview({ props }: { props: PageBlockProps }) {
  const { title, entries } = readCompanyHistory(props);
  const shown = entries.filter((e) => e.title.trim() || e.description.trim() || e.year.trim());

  return (
    <div className={styles.root}>
      <p className={styles.title}>{title.trim() || "Sejarah Perusahaan"}</p>
      {shown.length === 0 ? (
        <p className={styles.empty}>Belum ada tonggak. Buka pengaturan blok untuk menambahkan.</p>
      ) : (
        <ol className={styles.list}>
          {shown.slice(0, 6).map((e) => (
            <li key={e.id}>
              <span className={styles.year}>{e.year.trim() || "----"}</span>
              <span className={styles.text}>{e.title.trim() || "Tanpa judul"}</span>
            </li>
          ))}
        </ol>
      )}
      {shown.length > 6 && <p className={styles.more}>+{shown.length - 6} tonggak lain</p>}
    </div>
  );
}

import type { PageBlockProps } from "@/features/pages/page-layout";
import { readVisionMission } from "./vision-mission";
import styles from "./CompanyHistoryPreview.module.css";

/**
 * Preview ringkas di kanvas editor (`EditorBlock.tsx`): hanya penanda yang mudah dipilih/drag/resize.
 * Tampilan akurat (termasuk efek gulir) ada di preview publik, memakai renderer web yang sama.
 */
export function VisionMissionPreview({ props }: { props: PageBlockProps }) {
  const { vision, missions } = readVisionMission(props);
  const shown = missions.filter((m) => m.title.trim());

  return (
    <div className={styles.root}>
      <p className={styles.title}>{vision.trim() || "Visi dan misi"}</p>
      {!vision.trim() && shown.length === 0 ? (
        <p className={styles.empty}>No vision or missions yet. Open block settings to add them.</p>
      ) : (
        <ol className={styles.list}>
          {shown.slice(0, 5).map((m, i) => (
            <li key={m.id}>
              <span className={styles.year}>{String(i + 1).padStart(2, "0")}</span>
              <span className={styles.text}>{m.title.trim()}</span>
            </li>
          ))}
        </ol>
      )}
      {shown.length > 5 && <p className={styles.more}>+{shown.length - 5} misi lain</p>}
    </div>
  );
}

import type { CSSProperties } from "react";
import { VisionMissionMotion } from "./VisionMissionMotion";
import styles from "./VisionMission.module.css";

/**
 * Blok publik Visi dan Misi (`vision-mission`). Server Component: semua teks dirender
 * sebagai markup server dan tetap terbaca tanpa JavaScript. Efek gulir (kata visi terisi
 * warna, progres, misi bergantian) ada di `VisionMissionMotion` (client) dan boleh gagal.
 *
 * Props dibaca defensif: data kosong/rusak tidak membuat error (blok tidak tampil).
 */

type MediaLike = { storedName: string; alt?: string | null; [key: string]: unknown };
type Mission = {
  id: string;
  title: string;
  figure: string;
  caption: string;
  alt: string;
  media: MediaLike | null;
};

const isRecord = (v: unknown): v is Record<string, unknown> =>
  Boolean(v) && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v : "");

function readMissions(props: Record<string, unknown>): Mission[] {
  const raw = Array.isArray(props.missions) ? props.missions : [];
  return raw
    .filter(isRecord)
    .map((m, i) => ({
      id: str(m.id) || `mission-${i}`,
      title: str(m.title).trim(),
      figure: str(m.figure).trim(),
      caption: str(m.caption).trim(),
      alt: str(m.alt).trim(),
      media: isRecord(m.media) && typeof m.media.storedName === "string" ? (m.media as MediaLike) : null,
    }))
    .filter((m) => m.title);
}

export function visionMissionHasContent(props: Record<string, unknown>) {
  return str(props.vision).trim().length > 0 || readMissions(props).length > 0;
}

const norm = (w: string) => w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

/** "Rp 1 T" -> { pre: "Rp ", n: 1, suf: " T" }. Angka tidak bulat atau tanpa angka: tidak dihitung naik. */
function parseFigure(figure: string) {
  const m = /^(\D*?)(\d{1,6})(\D*)$/.exec(figure);
  return m ? { pre: m[1], n: Number(m[2]), suf: m[3] } : null;
}

export function VisionMission({
  props,
  headingId,
  mediaUrl,
}: {
  props: Record<string, unknown>;
  headingId: string;
  /** Media -> URL gambar; mengembalikan null bila tidak bisa dibuat. */
  mediaUrl?: (media: MediaLike) => string | null | undefined;
}) {
  const vision = str(props.vision).trim();
  const missions = readMissions(props);
  if (!vision && missions.length === 0) return null;

  const words = vision.split(/\s+/).filter(Boolean);
  const emphasis = new Set(
    str(props.emphasis)
      .split(/[,\n]/)
      .map(norm)
      .filter(Boolean),
  );
  const total = String(words.length).padStart(2, "0");
  const signature = `${vision}|${missions.map((m) => m.id).join(",")}`;

  return (
    <VisionMissionMotion signature={signature}>
      <section
        className={styles.root}
        aria-labelledby={headingId}
        style={{ "--vm-n": missions.length } as CSSProperties}
        data-vm-root
      >
        <h2 id={headingId} className={styles.vh}>
          Visi dan misi
        </h2>

        {vision && (
          <div className={styles.vision} data-vm-vision>
            <div className={styles.sk}>
              <div className={styles.top} aria-hidden="true">
                <span>Visi</span>
                <span className={styles.track}>
                  <i data-vm-bar />
                </span>
                <b data-vm-count data-total={words.length}>
                  {`00/${total}`}
                </b>
              </div>
              <div className={styles.vi}>
                <p className={styles.k}>Visi</p>
                <p className={styles.q}>
                  {words.map((w, i) => (
                    <span key={i}>
                      <span className={styles.w} data-vm-word data-em={emphasis.has(norm(w)) ? "" : undefined}>
                        {w}
                      </span>
                      {i < words.length - 1 ? " " : ""}
                    </span>
                  ))}
                </p>
              </div>
              <div className={styles.hint} data-vm-hint aria-hidden="true">
                <span>Gulir</span>
                <i />
              </div>
              <div className={styles.done} data-vm-done aria-hidden="true">
                <span>Lanjut ke misi</span>
                <svg viewBox="0 0 24 24" focusable="false">
                  <path d="M12 5v14M6 13l6 6 6-6" />
                </svg>
              </div>
            </div>
          </div>
        )}

        {missions.length > 0 && (
          <div className={styles.missions} data-vm-missions>
            <div className={styles.sk}>
              <div className={styles.mi}>
                <div className={styles.mh}>
                  <p className={styles.k}>Misi</p>
                  <ol className={styles.rail}>
                    {missions.map((m, i) => (
                      <li key={m.id}>
                        <button type="button" data-vm-rail={i} aria-label={`Misi ${i + 1}`}>
                          <b>{String(i + 1).padStart(2, "0")}</b>
                          <i />
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
                <div className={styles.stage}>
                  {missions.map((m, i) => {
                    const fig = parseFigure(m.figure);
                    const src = m.media && mediaUrl ? mediaUrl(m.media) || null : null;
                    const alt = m.alt || str(m.media?.alt) || m.title;
                    return (
                      <article key={m.id} className={styles.item} data-vm-item>
                        <div className={styles.tx}>
                          <p className={styles.no}>
                            Misi {String(i + 1).padStart(2, "0")} dari {String(missions.length).padStart(2, "0")}
                          </p>
                          <h3 className={styles.mt}>{m.title}</h3>
                          {src && (m.figure || m.caption) && (
                            <div className={styles.wj}>
                              <Facts m={m} fig={fig} />
                            </div>
                          )}
                        </div>
                        {src ? (
                          <figure className={styles.frame}>
                            {/* eslint-disable-next-line @next/next/no-img-element -- Media sudah punya varian ukuran. */}
                            <img className={styles.photo} src={src} alt={alt} loading="lazy" decoding="async" />
                          </figure>
                        ) : (
                          (m.figure || m.caption) && (
                            <div className={styles.panel}>
                              <Facts m={m} fig={fig} />
                            </div>
                          )
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </VisionMissionMotion>
  );
}

/** Angka pendukung + keterangan. Dipakai di panel biru (tanpa foto) dan di bawah judul (dengan foto). */
function Facts({
  m,
  fig,
}: {
  m: Mission;
  fig: ReturnType<typeof parseFigure>;
}) {
  return (
    <>
      {m.figure && (
        <>
          <span className={styles.pl}>Wujudnya</span>
          <b className={styles.fg} data-vm-fig data-n={fig?.n} data-pre={fig?.pre} data-suf={fig?.suf}>
            {m.figure}
          </b>
        </>
      )}
      {m.caption && <p>{m.caption}</p>}
    </>
  );
}

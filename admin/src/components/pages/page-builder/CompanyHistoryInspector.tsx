import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  Image as ImageIcon,
  Plus,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { MediaDialog } from "@/components/media/FeaturedImagePicker";
import type { PageBlockProps } from "@/features/pages/page-layout";
import {
  COMPANY_HISTORY_LIMITS as LIMITS,
  isFourDigitYear,
  newEntryId,
  readCompanyHistory,
  type CompanyHistoryEntry,
} from "./company-history";
import styles from "./CompanyHistoryInspector.module.css";

/**
 * Panel pengaturan blok Sejarah Perusahaan (`company-history`).
 *
 * - Semua perubahan lewat `onPropsChange({ ... })` (undo/redo, dirty state, save tetap jalan).
 * - Array `entries` selalu diganti secara immutable; `id` entri tidak pernah berubah.
 * - Urutan array = urutan kronologi di website. Naik/turun lewat tombol, tanpa library drag-and-drop.
 * - Validasi final ada di API; peringatan di sini hanya petunjuk dan tidak menghalangi simpan.
 * - Tidak ada data sejarah bawaan: blok baru kosong.
 */

const CONFIRM_MS = 3500;
const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(" ");

/** Pengubah objek media -> URL gambar. Teruskan helper `mediaUrl()` proyek (Media memakai `storedName`). */
export type MediaUrlResolver = (
  media: NonNullable<CompanyHistoryEntry["media"]>,
  size?: "thumb" | "medium" | "large",
) => string | null | undefined;

function mediaThumb(media: CompanyHistoryEntry["media"], resolve?: MediaUrlResolver): string | null {
  if (!media) return null;
  if (resolve) return resolve(media, "thumb") || null;
  const m = media as Record<string, unknown>;
  for (const key of ["thumbnailUrl", "thumbUrl", "url", "src"]) {
    const v = m[key];
    if (typeof v === "string" && v) return v;
  }
  return null;
}

function Counter({ length, max }: { length: number; max: number }) {
  const on = length >= Math.ceil(max * 0.8);
  return (
    <span className={cx(styles.counter, on && styles.counterOn, on && length >= max && styles.counterMax)} aria-hidden="true">
      {on ? `${length}/${max}` : ""}
    </span>
  );
}

export function CompanyHistoryInspector({
  props,
  onPropsChange,
  mediaUrl,
}: {
  props: PageBlockProps;
  onPropsChange: (partial: PageBlockProps) => void;
  mediaUrl?: MediaUrlResolver;
}) {
  const uid = useId();
  const data = readCompanyHistory(props);
  const { entries } = data;

  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [pickFor, setPickFor] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const focusYear = useRef<string | null>(null);
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const yearRefs = useRef(new Map<string, HTMLInputElement>());

  useEffect(() => () => clearTimeout(confirmTimer.current), []);
  useEffect(() => {
    if (focusYear.current) {
      yearRefs.current.get(focusYear.current)?.focus();
      focusYear.current = null;
    }
  });

  const setEntries = (next: CompanyHistoryEntry[]) => onPropsChange({ entries: next });
  const patch = (id: string, p: Partial<CompanyHistoryEntry>) =>
    setEntries(entries.map((e) => (e.id === id ? { ...e, ...p } : e)));

  const add = () => {
    if (entries.length >= LIMITS.entries) return;
    const id = newEntryId();
    setEntries([...entries, { id, year: "", title: "", description: "" }]);
    setOpenId(id);
    focusYear.current = id;
    setAnnounce(`Tonggak ${entries.length + 1} ditambahkan.`);
  };

  const move = (index: number, dir: -1 | 1) => {
    const to = index + dir;
    if (to < 0 || to >= entries.length) return;
    const next = [...entries];
    [next[index], next[to]] = [next[to], next[index]];
    setEntries(next);
    setAnnounce(`Tonggak dipindah ke urutan ${to + 1} dari ${entries.length}.`);
  };

  const remove = (id: string) => {
    if (confirmId !== id) {
      setConfirmId(id);
      clearTimeout(confirmTimer.current);
      confirmTimer.current = setTimeout(() => setConfirmId(null), CONFIRM_MS);
      return;
    }
    clearTimeout(confirmTimer.current);
    setConfirmId(null);
    if (openId === id) setOpenId(null);
    setEntries(entries.filter((e) => e.id !== id));
    setAnnounce("Tonggak dihapus.");
  };

  const years = entries.map((e) => e.year.trim());
  const sortable = entries.length > 1 && years.every(isFourDigitYear);
  const sortedYears = [...years].sort((a, b) => Number(a) - Number(b));
  const unsorted = sortable && years.some((y, i) => y !== sortedYears[i]);
  const sortByYear = () => {
    // sort stabil: tahun sama mempertahankan urutan yang sudah ada
    const next = entries
      .map((e, i) => ({ e, i }))
      .sort((a, b) => Number(a.e.year) - Number(b.e.year) || a.i - b.i)
      .map((x) => x.e);
    setEntries(next);
    setAnnounce("Tonggak diurutkan dari tahun terlama.");
  };

  const full = entries.length >= LIMITS.entries;

  return (
    <div className={styles.root}>
      <div className={styles.visuallyHidden} role="status" aria-live="polite">
        {announce}
      </div>

      <header className={styles.intro}>
        <h2>Sejarah Perusahaan</h2>
        <p>Kronologi tonggak perusahaan. Urutan di sini sama dengan urutan di website, dari yang terlama ke terbaru.</p>
      </header>

      <section className={styles.group} aria-labelledby={`${uid}-head`}>
        <div className={styles.groupHead}>
          <h3 id={`${uid}-head`}>Judul dan pengantar</h3>
        </div>
        <div className={styles.field}>
          <div className={styles.label}>
            <label htmlFor={`${uid}-title`}>Judul</label>
            <Counter length={data.title.length} max={LIMITS.title} />
          </div>
          <input
            id={`${uid}-title`}
            className={styles.input}
            type="text"
            autoComplete="off"
            maxLength={LIMITS.title}
            value={data.title}
            placeholder="Sejarah BPR Gunung Rizki"
            onChange={(e: ChangeEvent<HTMLInputElement>) => onPropsChange({ title: e.target.value })}
          />
        </div>
        <div className={styles.field}>
          <div className={styles.label}>
            <label htmlFor={`${uid}-desc`}>Pengantar (opsional)</label>
            <Counter length={(data.description ?? "").length} max={LIMITS.description} />
          </div>
          <textarea
            id={`${uid}-desc`}
            className={styles.textarea}
            rows={4}
            maxLength={LIMITS.description}
            value={data.description ?? ""}
            aria-describedby={`${uid}-desc-help`}
            onChange={(e) => onPropsChange({ description: e.target.value })}
          />
          <p className={styles.help} id={`${uid}-desc-help`}>
            Teks biasa. Baris kosong memulai paragraf baru.
          </p>
        </div>
      </section>

      <section className={styles.group} aria-labelledby={`${uid}-list`}>
        <div className={styles.groupHead}>
          <h3 id={`${uid}-list`}>Tonggak</h3>
          <span className={cx(styles.count, full && styles.countFull)}>
            {entries.length}/{LIMITS.entries}
          </span>
        </div>

        {unsorted && (
          <button type="button" className={styles.sortButton} onClick={sortByYear}>
            <ArrowUpDown size={14} aria-hidden="true" /> Urutkan dari tahun terlama
          </button>
        )}

        {entries.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>Belum ada tonggak</p>
            <p className={styles.help}>
              Tambahkan tonggak pertama. Isi tahun, judul, dan keterangannya sesuai teks sejarah resmi perusahaan.
              Blok ini tidak tampil di website sebelum ada tonggak yang berisi.
            </p>
          </div>
        ) : (
          <ol className={styles.list}>
            {entries.map((entry, index) => {
              const open = openId === entry.id;
              const bodyId = `${uid}-${entry.id}-body`;
              const shownTitle = entry.title.trim() || "Tanpa judul";
              const yearBad = entry.year.trim() !== "" && !isFourDigitYear(entry.year);
              const thumb = mediaThumb(entry.media, mediaUrl);
              const hasPhoto = Boolean(entry.mediaId);
              const confirming = confirmId === entry.id;
              return (
                <li key={entry.id} className={cx(styles.row, open && styles.rowOpen)}>
                  <div className={styles.rowTop}>
                    <button
                      type="button"
                      className={styles.summary}
                      aria-expanded={open}
                      aria-controls={bodyId}
                      onClick={() => setOpenId(open ? null : entry.id)}
                    >
                      <span className={styles.year}>{entry.year.trim() || "----"}</span>
                      <span className={styles.rowTitle}>{shownTitle}</span>
                      <ChevronDown size={16} className={styles.chev} aria-hidden="true" />
                    </button>
                    <span className={styles.move}>
                      <button
                        type="button"
                        className={styles.iconButton}
                        aria-label={`Naikkan tonggak ${shownTitle}`}
                        disabled={index === 0}
                        onClick={() => move(index, -1)}
                      >
                        <ArrowUp size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className={styles.iconButton}
                        aria-label={`Turunkan tonggak ${shownTitle}`}
                        disabled={index === entries.length - 1}
                        onClick={() => move(index, 1)}
                      >
                        <ArrowDown size={15} aria-hidden="true" />
                      </button>
                    </span>
                  </div>

                  <div className={styles.rowBody} id={bodyId} hidden={!open}>
                    <div className={styles.pair}>
                      <div className={styles.field}>
                        <div className={styles.label}>
                          <label htmlFor={`${bodyId}-year`}>Tahun</label>
                        </div>
                        <input
                          id={`${bodyId}-year`}
                          ref={(el) => {
                            if (el) yearRefs.current.set(entry.id, el);
                            else yearRefs.current.delete(entry.id);
                          }}
                          className={cx(styles.input, yearBad && styles.inputWarn)}
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          maxLength={LIMITS.year}
                          value={entry.year}
                          placeholder="2000"
                          aria-invalid={yearBad || undefined}
                          aria-describedby={yearBad ? `${bodyId}-yearhelp` : undefined}
                          onChange={(e) => patch(entry.id, { year: e.target.value })}
                        />
                      </div>
                      <div className={styles.field}>
                        <div className={styles.label}>
                          <label htmlFor={`${bodyId}-title`}>Judul tonggak</label>
                          <Counter length={entry.title.length} max={LIMITS.entryTitle} />
                        </div>
                        <input
                          id={`${bodyId}-title`}
                          className={styles.input}
                          type="text"
                          autoComplete="off"
                          maxLength={LIMITS.entryTitle}
                          value={entry.title}
                          onChange={(e) => patch(entry.id, { title: e.target.value })}
                        />
                      </div>
                    </div>
                    {yearBad && (
                      <p className={styles.warn} id={`${bodyId}-yearhelp`}>
                        <TriangleAlert size={13} aria-hidden="true" /> Gunakan 4 digit (mis. 2000) agar urutan dan indeks tahun benar.
                      </p>
                    )}

                    <div className={styles.field}>
                      <div className={styles.label}>
                        <label htmlFor={`${bodyId}-desc`}>Keterangan</label>
                        <Counter length={entry.description.length} max={LIMITS.entryDescription} />
                      </div>
                      <textarea
                        id={`${bodyId}-desc`}
                        className={styles.textarea}
                        rows={5}
                        maxLength={LIMITS.entryDescription}
                        value={entry.description}
                        onChange={(e) => patch(entry.id, { description: e.target.value })}
                      />
                    </div>

                    <div className={styles.photo}>
                      <div className={styles.thumb} aria-hidden="true">
                        {thumb ? <img src={thumb} alt="" /> : <ImageIcon size={18} />}
                      </div>
                      <div className={styles.photoBody}>
                        <p className={styles.photoLabel}>Foto (opsional)</p>
                        <div className={styles.photoActions}>
                          <button type="button" className={styles.softButton} onClick={() => setPickFor(entry.id)}>
                            {hasPhoto ? "Ganti foto" : "Pilih dari pustaka media"}
                          </button>
                          {hasPhoto && (
                            <button
                              type="button"
                              className={styles.linkButton}
                              onClick={() => patch(entry.id, { mediaId: undefined, media: null, alt: undefined })}
                            >
                              Lepas foto
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    {hasPhoto && (
                      <div className={styles.field}>
                        <div className={styles.label}>
                          <label htmlFor={`${bodyId}-alt`}>Teks alternatif foto</label>
                          <Counter length={(entry.alt ?? "").length} max={LIMITS.alt} />
                        </div>
                        <input
                          id={`${bodyId}-alt`}
                          className={styles.input}
                          type="text"
                          autoComplete="off"
                          maxLength={LIMITS.alt}
                          value={entry.alt ?? ""}
                          placeholder={entry.media?.alt || "Jelaskan isi foto"}
                          onChange={(e) => patch(entry.id, { alt: e.target.value })}
                        />
                      </div>
                    )}

                    <div className={styles.rowFoot}>
                      <button
                        type="button"
                        className={cx(styles.deleteButton, confirming && styles.deleteConfirm)}
                        onClick={() => remove(entry.id)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        {confirming ? "Klik lagi untuk menghapus" : "Hapus tonggak"}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <button type="button" className={styles.add} onClick={add} disabled={full}>
          <Plus size={15} aria-hidden="true" /> {full ? "Batas tonggak tercapai" : "Tambah tonggak"}
        </button>
      </section>

      {pickFor && (
        <MediaDialog
          onClose={() => setPickFor(null)}
          onSelect={(media) => {
            const id = pickFor;
            setPickFor(null);
            if (!id) return;
            patch(id, { mediaId: media.id, media, alt: entries.find((e) => e.id === id)?.alt ?? "" });
          }}
          onSelectMulti={() => setPickFor(null)}
        />
      )}
    </div>
  );
}

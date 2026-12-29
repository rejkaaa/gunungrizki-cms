import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Image as ImageIcon, Plus, Trash2, TriangleAlert } from "lucide-react";
import { MediaDialog } from "@/components/media/FeaturedImagePicker";
import type { PageBlockProps } from "@/features/pages/page-layout";
import {
  VISION_MISSION_LIMITS as LIMITS,
  newMissionId,
  readVisionMission,
  unmatchedEmphasis,
  type VisionMissionItem,
  type VisionMissionMedia,
} from "./vision-mission";
import { InspectorSection } from "./InspectorSection";
import styles from "./CompanyHistoryInspector.module.css";

/**
 * Panel pengaturan blok Visi dan Misi (`vision-mission`).
 * Memakai gaya inspector Company history agar tampil seragam.
 *
 * - Semua perubahan lewat `onPropsChange({ ... })` (undo/redo, dirty state, save tetap jalan).
 * - Array `missions` selalu diganti secara immutable; `id` misi tidak pernah berubah.
 * - Validasi final ada di API; peringatan di sini hanya petunjuk dan tidak menghalangi simpan.
 * - Tidak ada isi bawaan: blok baru kosong.
 */

const CONFIRM_MS = 3500;

/** Pengubah objek media -> URL gambar. Teruskan helper `mediaUrl()` proyek (Media memakai `storedName`). */
export type MediaUrlResolver = (
  media: VisionMissionMedia,
  size?: "thumb" | "medium" | "large",
) => string | null | undefined;

function mediaThumb(media: VisionMissionMedia | null | undefined, resolve?: MediaUrlResolver): string | null {
  if (!media) return null;
  if (resolve) return resolve(media, "thumb") || null;
  for (const key of ["thumbnailUrl", "thumbUrl", "url", "src"]) {
    const v = media[key];
    if (typeof v === "string" && v) return v;
  }
  return null;
}
const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(" ");

function Counter({ length, max }: { length: number; max: number }) {
  const on = length >= Math.ceil(max * 0.8);
  return (
    <span className={cx(styles.counter, on && styles.counterOn, on && length >= max && styles.counterMax)} aria-hidden="true">
      {on ? `${length}/${max}` : ""}
    </span>
  );
}

export function VisionMissionInspector({
  props,
  onPropsChange,
  mediaUrl,
}: {
  props: PageBlockProps;
  mediaUrl?: MediaUrlResolver;
  onPropsChange: (partial: PageBlockProps) => void;
}) {
  const uid = useId();
  const { vision, emphasis, missions } = readVisionMission(props);

  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const [pickFor, setPickFor] = useState<string | null>(null);
  const focusId = useRef<string | null>(null);
  const confirmTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const titleRefs = useRef(new Map<string, HTMLTextAreaElement>());

  useEffect(() => () => clearTimeout(confirmTimer.current), []);
  useEffect(() => {
    if (focusId.current) {
      titleRefs.current.get(focusId.current)?.focus();
      focusId.current = null;
    }
  });

  const setMissions = (next: VisionMissionItem[]) => onPropsChange({ missions: next });
  const patch = (id: string, p: Partial<VisionMissionItem>) =>
    setMissions(missions.map((m) => (m.id === id ? { ...m, ...p } : m)));

  const add = () => {
    if (missions.length >= LIMITS.missions) return;
    const id = newMissionId();
    setMissions([...missions, { id, title: "", figure: "", caption: "" }]);
    setOpenId(id);
    focusId.current = id;
    setAnnounce(`Misi ${missions.length + 1} ditambahkan.`);
  };

  const move = (index: number, dir: -1 | 1) => {
    const to = index + dir;
    if (to < 0 || to >= missions.length) return;
    const next = [...missions];
    [next[index], next[to]] = [next[to], next[index]];
    setMissions(next);
    setAnnounce(`Misi dipindah ke urutan ${to + 1}.`);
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
    setMissions(missions.filter((m) => m.id !== id));
    setAnnounce("Misi dihapus.");
  };

  const lost = unmatchedEmphasis(vision, emphasis);
  const full = missions.length >= LIMITS.missions;

  return (
    <div className={styles.root}>
      <div className={styles.visuallyHidden} role="status" aria-live="polite">
        {announce}
      </div>

      <header className={styles.intro}>
        <p>
          Visi tampil dulu: kata-katanya terisi warna saat halaman digulir. Setelah itu misi tampil satu per satu.
          Blok ini tidak tampil di website sebelum ada visi atau misi yang berisi.
        </p>
      </header>

      <InspectorSection id="vm.vision" title="Vision">
        <div className={styles.field}>
          <div className={styles.label}>
            <label htmlFor={`${uid}-vision`}>Kalimat visi</label>
            <Counter length={vision.length} max={LIMITS.vision} />
          </div>
          <textarea
            id={`${uid}-vision`}
            className={styles.textarea}
            rows={3}
            maxLength={LIMITS.vision}
            value={vision}
            placeholder="Tulis visi resmi perusahaan"
            onChange={(e: ChangeEvent<HTMLTextAreaElement>) => onPropsChange({ vision: e.target.value })}
          />
        </div>
        <div className={styles.field}>
          <div className={styles.label}>
            <label htmlFor={`${uid}-em`}>Kata yang diberi warna aksen (opsional)</label>
            <Counter length={emphasis.length} max={LIMITS.emphasis} />
          </div>
          <input
            id={`${uid}-em`}
            className={styles.input}
            type="text"
            autoComplete="off"
            maxLength={LIMITS.emphasis}
            value={emphasis}
            placeholder="Berkarakter, Terpercaya"
            aria-describedby={`${uid}-em-help`}
            onChange={(e) => onPropsChange({ emphasis: e.target.value })}
          />
          <p className={styles.help} id={`${uid}-em-help`}>
            Pisahkan dengan koma. Kata ini tampil oranye dan bergaris bawah setelah terisi.
          </p>
          {lost.length > 0 && (
            <p className={styles.warn}>
              <TriangleAlert size={13} aria-hidden="true" /> Tidak ada di kalimat visi: {lost.join(", ")}.
            </p>
          )}
        </div>
      </InspectorSection>

      <InspectorSection
        id="vm.missions"
        title="Missions"
        action={
          <span className={cx(styles.count, full && styles.countFull)}>
            {missions.length}/{LIMITS.missions}
          </span>
        }
      >
        {missions.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>Belum ada misi</p>
            <p className={styles.help}>
              Tambahkan misi pertama. Angka pendukung dan keterangannya boleh dikosongkan; isi hanya bila fakta
              itu benar dan bisa dibuktikan.
            </p>
          </div>
        ) : (
          <ol className={styles.list}>
            {missions.map((m, index) => {
              const open = openId === m.id;
              const bodyId = `${uid}-${m.id}-body`;
              const confirming = confirmId === m.id;
              const thumb = mediaThumb(m.media, mediaUrl);
              const hasPhoto = Boolean(m.mediaId);
              return (
                <li key={m.id} className={cx(styles.row, open && styles.rowOpen)}>
                  <div className={styles.rowTop}>
                    <button
                      type="button"
                      className={styles.summary}
                      aria-expanded={open}
                      aria-controls={bodyId}
                      onClick={() => setOpenId(open ? null : m.id)}
                    >
                      <span className={styles.year}>{String(index + 1).padStart(2, "0")}</span>
                      <span className={styles.rowTitle}>{m.title.trim() || "Tanpa judul"}</span>
                      <ChevronDown size={16} className={styles.chev} aria-hidden="true" />
                    </button>
                    <span className={styles.move}>
                      <button
                        type="button"
                        className={styles.iconButton}
                        aria-label={`Naikkan misi ${index + 1}`}
                        disabled={index === 0}
                        onClick={() => move(index, -1)}
                      >
                        <ArrowUp size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className={styles.iconButton}
                        aria-label={`Turunkan misi ${index + 1}`}
                        disabled={index === missions.length - 1}
                        onClick={() => move(index, 1)}
                      >
                        <ArrowDown size={15} aria-hidden="true" />
                      </button>
                    </span>
                  </div>

                  <div className={styles.rowBody} id={bodyId} hidden={!open}>
                    <div className={styles.field}>
                      <div className={styles.label}>
                        <label htmlFor={`${bodyId}-title`}>Kalimat misi</label>
                        <Counter length={m.title.length} max={LIMITS.missionTitle} />
                      </div>
                      <textarea
                        id={`${bodyId}-title`}
                        ref={(el) => {
                          if (el) titleRefs.current.set(m.id, el);
                          else titleRefs.current.delete(m.id);
                        }}
                        className={styles.textarea}
                        rows={3}
                        maxLength={LIMITS.missionTitle}
                        value={m.title}
                        onChange={(e) => patch(m.id, { title: e.target.value })}
                      />
                    </div>
                    <div className={styles.pair}>
                      <div className={styles.field}>
                        <div className={styles.label}>
                          <label htmlFor={`${bodyId}-fig`}>Angka pendukung</label>
                        </div>
                        <input
                          id={`${bodyId}-fig`}
                          className={styles.input}
                          type="text"
                          autoComplete="off"
                          maxLength={LIMITS.figure}
                          value={m.figure}
                          placeholder="Rp 1 T"
                          onChange={(e) => patch(m.id, { figure: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className={styles.field}>
                      <div className={styles.label}>
                        <label htmlFor={`${bodyId}-cap`}>Keterangan angka</label>
                        <Counter length={m.caption.length} max={LIMITS.caption} />
                      </div>
                      <textarea
                        id={`${bodyId}-cap`}
                        className={styles.textarea}
                        rows={3}
                        maxLength={LIMITS.caption}
                        value={m.caption}
                        placeholder="Contoh: total aset pada 2020"
                        onChange={(e) => patch(m.id, { caption: e.target.value })}
                      />
                      <p className={styles.help}>
                        Angka bulat (mis. 14 atau Rp 1 T) dihitung naik saat misi tampil.
                      </p>
                    </div>
                    <div className={styles.photo}>
                      <div className={styles.thumb} aria-hidden="true">
                        {thumb ? <img src={thumb} alt="" /> : <ImageIcon size={18} />}
                      </div>
                      <div className={styles.photoBody}>
                        <p className={styles.photoLabel}>Foto (opsional)</p>
                        <div className={styles.photoActions}>
                          <button type="button" className={styles.softButton} onClick={() => setPickFor(m.id)}>
                            {hasPhoto ? "Ganti foto" : "Pilih dari Pustaka Media"}
                          </button>
                          {hasPhoto && (
                            <button
                              type="button"
                              className={styles.linkButton}
                              onClick={() => patch(m.id, { mediaId: undefined, media: null, alt: undefined })}
                            >
                              Hapus foto
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    {hasPhoto && (
                      <div className={styles.field}>
                        <div className={styles.label}>
                          <label htmlFor={`${bodyId}-alt`}>Teks alternatif foto</label>
                          <Counter length={(m.alt ?? "").length} max={LIMITS.alt} />
                        </div>
                        <input
                          id={`${bodyId}-alt`}
                          className={styles.input}
                          type="text"
                          autoComplete="off"
                          maxLength={LIMITS.alt}
                          value={m.alt ?? ""}
                          placeholder={m.media?.alt || "Jelaskan isi foto"}
                          onChange={(e) => patch(m.id, { alt: e.target.value })}
                        />
                      </div>
                    )}
                    <div className={styles.rowFoot}>
                      <button
                        type="button"
                        className={cx(styles.deleteButton, confirming && styles.deleteConfirm)}
                        onClick={() => remove(m.id)}
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        {confirming ? "Klik lagi untuk menghapus" : "Hapus misi"}
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <button type="button" className={styles.add} onClick={add} disabled={full}>
          <Plus size={15} aria-hidden="true" /> {full ? "Batas misi tercapai" : "Tambah misi"}
        </button>
      </InspectorSection>

      {pickFor && (
        <MediaDialog
          onClose={() => setPickFor(null)}
          onSelect={(media) => {
            const id = pickFor;
            setPickFor(null);
            if (!id) return;
            patch(id, {
              mediaId: media.id,
              media: media as unknown as VisionMissionMedia,
              alt: missions.find((x) => x.id === id)?.alt ?? "",
            });
          }}
          onSelectMulti={() => setPickFor(null)}
        />
      )}
    </div>
  );
}

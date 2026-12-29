import { useState, type FormEvent } from "react";
import { ImagePlus, LoaderCircle, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { MediaDialog } from "@/components/media/FeaturedImagePicker";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { mediaUrl } from "@/features/media/useMedia";
import type { Media } from "@/features/posts/usePosts";
import { getApiErrorMessage } from "@/lib/api";
import {
  LEVEL_LABEL,
  useCreateAnnouncement,
  useDeleteAnnouncement,
  useUpdateAnnouncement,
  type Announcement,
  type AnnouncementLevel,
  type AnnouncementPayload,
} from "@/features/announcements/useAnnouncements";
import s from "./AnnouncementForm.module.css";

const LEVELS: AnnouncementLevel[] = ["CRITICAL", "IMPORTANT", "INFO"];

const LEVEL_HINT: Record<AnnouncementLevel, string> = {
  CRITICAL:
    "Selalu muncul sebagai pop-up satu kali per pengunjung, lalu tetap ada di daftar lonceng. Pakai untuk peringatan penipuan atau gangguan layanan.",
  IMPORTANT:
    "Masuk daftar lonceng dengan penanda oranye. Aktifkan pop-up bila perlu dilihat semua pengunjung.",
  INFO: "Masuk daftar lonceng saja, cocok untuk kabar biasa seperti artikel baru.",
};

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function fromLocalInput(value: string) {
  return value ? new Date(value).toISOString() : null;
}

type Props = {
  /** Pengumuman yang diedit; null berarti membuat baru. */
  announcement: Announcement | null;
  canDelete: boolean;
  onSaved: (id: string) => void;
  onDeleted: () => void;
  onCancelNew: () => void;
};

export function AnnouncementForm({
  announcement,
  canDelete,
  onSaved,
  onDeleted,
  onCancelNew,
}: Props) {
  const create = useCreateAnnouncement();
  const update = useUpdateAnnouncement();
  const remove = useDeleteAnnouncement();
  const confirm = useConfirm();

  const [level, setLevel] = useState<AnnouncementLevel>(announcement?.level ?? "INFO");
  const [title, setTitle] = useState(announcement?.title ?? "");
  const [summary, setSummary] = useState(announcement?.summary ?? "");
  const [body, setBody] = useState(announcement?.body ?? "");
  const [showPopup, setShowPopup] = useState(announcement?.showPopup ?? false);
  const [imageOnly, setImageOnly] = useState(announcement?.imageOnly ?? false);
  const [image, setImage] = useState<Media | null>(announcement?.image ?? null);
  const [imageAlt, setImageAlt] = useState(announcement?.imageAlt ?? announcement?.image?.alt ?? "");
  const [linkUrl, setLinkUrl] = useState(announcement?.linkUrl ?? "");
  const [linkText, setLinkText] = useState(announcement?.linkText ?? "");
  const [startsAt, setStartsAt] = useState(toLocalInput(announcement?.startsAt ?? null));
  const [endsAt, setEndsAt] = useState(toLocalInput(announcement?.endsAt ?? null));
  const [isActive, setIsActive] = useState(announcement?.isActive ?? true);
  const [pilihGambar, setPilihGambar] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sedangSimpan = create.isPending || update.isPending;
  const popupWajib = level === "CRITICAL";
  // Mode gambar saja perlu gambar dan tidak berlaku untuk pengumuman kritis.
  const gambarSajaBisa = !!image && !popupWajib;

  function cek(): string | null {
    if (!title.trim()) return "Judul wajib diisi.";
    if (!summary.trim()) return "Ringkasan wajib diisi.";
    if (image && !imageAlt.trim()) return "Teks alternatif gambar wajib diisi.";
    if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt)) {
      return "Waktu berakhir harus setelah waktu mulai.";
    }
    return null;
  }

  async function simpan(event: FormEvent) {
    event.preventDefault();
    const pesan = cek();
    setError(pesan);
    if (pesan) return;

    const payload: AnnouncementPayload = {
      title: title.trim(),
      summary: summary.trim(),
      body: body.trim() || null,
      level,
      showPopup: popupWajib ? true : showPopup,
      imageOnly: gambarSajaBisa && imageOnly,
      linkUrl: linkUrl.trim() || null,
      linkText: linkText.trim() || null,
      imageId: image?.id ?? null,
      imageAlt: image ? imageAlt.trim() : null,
      startsAt: fromLocalInput(startsAt),
      endsAt: fromLocalInput(endsAt),
      isActive,
    };

    try {
      const hasil = announcement
        ? await update.mutateAsync({ id: announcement.id, ...payload })
        : await create.mutateAsync(payload);
      toast.success(announcement ? "Pengumuman disimpan" : "Pengumuman dibuat");
      onSaved(hasil.id);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  }

  async function hapus() {
    if (!announcement) return;
    const setuju = await confirm({
      judul: "Delete announcement",
      pesan: "Pengumuman ini akan dihapus permanen dan hilang dari situs.",
      teksSetuju: "Delete",
      berbahaya: true,
    });
    if (!setuju) return;
    try {
      await remove.mutateAsync(announcement.id);
      toast.success("Pengumuman dihapus");
      onDeleted();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  return (
    <form className={s.form} onSubmit={simpan} noValidate>
      <fieldset className={s.group}>
        <legend className={s.legend}>Tingkat</legend>
        <div className={s.levels} role="radiogroup" aria-label="Tingkat pengumuman">
          {LEVELS.map((item) => (
            <label key={item} className={`${s.level} ${s[`level${item}`]}`}>
              <input
                type="radio"
                name="level"
                value={item}
                checked={level === item}
                onChange={() => setLevel(item)}
              />
              <span>{LEVEL_LABEL[item]}</span>
            </label>
          ))}
        </div>
        <p className={s.hint}>{LEVEL_HINT[level]}</p>
      </fieldset>

      <label className={s.field}>
        <span>Judul</span>
        <input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="Contoh: Jam layanan akhir tahun" />
      </label>

      <label className={s.field}>
        <span>Ringkasan</span>
        <textarea rows={2} value={summary} maxLength={200} onChange={(e) => setSummary(e.target.value)} placeholder="Satu atau dua kalimat inti pengumuman" />
        <small>Wajib. Tampil di daftar lonceng dan di bawah gambar, jadi pesan penting jangan hanya ada di gambar.</small>
      </label>

      <label className={s.field}>
        <span>Detail (opsional)</span>
        <textarea rows={5} value={body} maxLength={2000} onChange={(e) => setBody(e.target.value)} placeholder="Penjelasan lengkap bila diperlukan" />
        <small>Teks polos. Pisahkan paragraf dengan baris kosong.</small>
      </label>

      <div className={s.group}>
        <span className={s.legend}>Gambar (opsional)</span>
        {image ? (
          <div className={s.imageRow}>
            <img className={s.thumb} src={mediaUrl(image, "thumb")} alt="" />
            <div className={s.imageActions}>
              <p className={s.fileName}>{image.filename}</p>
              <div className={s.inline}>
                <button type="button" className={s.ghost} onClick={() => setPilihGambar(true)}>
                  <ImagePlus size={14} aria-hidden="true" /> Ganti gambar
                </button>
                <button
                  type="button"
                  className={s.ghost}
                  onClick={() => {
                    setImage(null);
                    setImageAlt("");
                  }}
                >
                  <X size={14} aria-hidden="true" /> Hapus gambar
                </button>
              </div>
            </div>
          </div>
        ) : (
          <button type="button" className={s.pick} onClick={() => setPilihGambar(true)}>
            <ImagePlus size={16} aria-hidden="true" /> Pilih dari pustaka media
          </button>
        )}
        {image && (
          <label className={s.field}>
            <span>Teks alternatif gambar</span>
            <input value={imageAlt} maxLength={200} onChange={(e) => setImageAlt(e.target.value)} placeholder="Jelaskan isi gambar secara singkat" />
            <small>Wajib. Dibaca pembaca layar. Bila gambar berisi jadwal, tarif, atau syarat, tulis juga di ringkasan atau detail.</small>
          </label>
        )}
      </div>

      <div className={s.twoCol}>
        <label className={s.field}>
          <span>Alamat tautan</span>
          <input value={linkUrl} maxLength={500} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://… atau /produk" />
        </label>
        <label className={s.field}>
          <span>Teks tautan</span>
          <input value={linkText} maxLength={40} onChange={(e) => setLinkText(e.target.value)} placeholder="Selengkapnya" />
        </label>
      </div>

      <div className={s.twoCol}>
        <label className={s.field}>
          <span>Mulai tampil</span>
          <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
          <small>Kosongkan untuk tampil langsung.</small>
        </label>
        <label className={s.field}>
          <span>Berakhir</span>
          <input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
          <small>Kosongkan bila tanpa batas waktu.</small>
        </label>
      </div>

      <div className={s.switches}>
        <label className={s.switch}>
          <input
            type="checkbox"
            checked={popupWajib ? true : showPopup}
            disabled={popupWajib}
            onChange={(e) => setShowPopup(e.target.checked)}
          />
          <span>
            Tampilkan sebagai pop-up
            <small>{popupWajib ? "Pengumuman kritis selalu pop-up." : "Muncul sekali per pengunjung."}</small>
          </span>
        </label>
        <label className={s.switch}>
          <input
            type="checkbox"
            checked={gambarSajaBisa && imageOnly}
            disabled={!gambarSajaBisa}
            onChange={(e) => setImageOnly(e.target.checked)}
          />
          <span>
            Pop-up hanya gambar
            <small>
              {!image
                ? "Pilih gambar terlebih dahulu."
                : popupWajib
                  ? "Pengumuman kritis harus memuat teks."
                  : "Pop-up menampilkan gambar saja. Judul dan teks tetap ada di daftar pengumuman (ikon lonceng). Bila ada tautan, gambar bisa diklik."}
            </small>
          </span>
        </label>
        <label className={s.switch}>
          <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
          <span>
            Aktif
            <small>Matikan untuk menyembunyikan tanpa menghapus.</small>
          </span>
        </label>
      </div>

      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}

      <div className={s.actions}>
        <button type="submit" className={s.save} disabled={sedangSimpan}>
          {sedangSimpan && <LoaderCircle size={15} className={s.spin} aria-hidden="true" />}
          {announcement ? "Simpan perubahan" : "Buat pengumuman"}
        </button>
        {!announcement && (
          <button type="button" className={s.ghost} onClick={onCancelNew}>
            Batal
          </button>
        )}
        {announcement && canDelete && (
          <button type="button" className={s.danger} onClick={() => void hapus()} disabled={remove.isPending}>
            <Trash2 size={14} aria-hidden="true" /> Hapus
          </button>
        )}
      </div>

      {pilihGambar && (
        <MediaDialog
          onClose={() => setPilihGambar(false)}
          onSelect={(media) => {
            setPilihGambar(false);
            setImage(media);
            setImageAlt((lama) => lama.trim() || media.alt || "");
          }}
        />
      )}
    </form>
  );
}

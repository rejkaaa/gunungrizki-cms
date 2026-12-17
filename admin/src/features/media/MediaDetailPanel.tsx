import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { Download, ExternalLink, X } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "@/lib/api";
import { mediaUrl } from "./useMedia";
import styles from "./MediaDetailPanel.module.css";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import type { Media } from "@/features/posts/usePosts";

type UsageItem = { jenis: string; judul: string; peran: string; rute: string };
type FormData = { title: string; alt: string; caption: string; credit: string; tags: string };

type Props = {
  media: Media;
  onClose: () => void;
  onChanged: () => void;
};

const SIZE_OPTIONS = ["thumb", "medium", "large", "full"] as const;

function imageUrl(media: Media, size: (typeof SIZE_OPTIONS)[number]) {
  return size === "full" ? mediaUrl(media) : mediaUrl(media, size);
}

function formatBytes(size?: number) {
  if (size == null) return "—";
  return size < 1024 * 1024 ? `${(size / 1024).toFixed(0)} KB` : `${(size / 1024 / 1024).toFixed(1)} MB`;
}

export function MediaDetailPanel({ media, onClose, onChanged }: Props) {
  const [form, setForm] = useState<FormData>({ title: "", alt: "", caption: "", credit: "", tags: "" });
  const [usage, setUsage] = useState<UsageItem[]>([]);
  const [loadingUsage, setLoadingUsage] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const confirm = useConfirm();

  useEffect(() => {
    setForm({
      title: media.title ?? "",
      alt: media.alt ?? "",
      caption: media.caption ?? "",
      credit: media.credit ?? "",
      tags: media.tags?.join(", ") ?? "",
    });
    setDirty(false);
  }, [media.id, media.title, media.alt, media.caption, media.credit, media.tags]);

  useEffect(() => {
    let cancelled = false;
    setLoadingUsage(true);
    api.get(`/media/${media.id}/usage`)
      .then((response) => { if (!cancelled) setUsage(response.data.pemakaian ?? []); })
      .catch(() => { if (!cancelled) setUsage([]); })
      .finally(() => { if (!cancelled) setLoadingUsage(false); });
    return () => { cancelled = true; };
  }, [media.id]);

  function change(field: keyof FormData, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setDirty(true);
  }

  async function saveMetadata() {
    setSaving(true);
    try {
      await api.patch(`/media/${media.id}`, {
        title: form.title,
        alt: form.alt,
        caption: form.caption,
        credit: form.credit,
        tags: form.tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      });
      setDirty(false);
      toast.success("Informasi aset disimpan");
      onChanged();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  async function copyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("URL disalin");
    } catch {
      toast.error("URL tidak dapat disalin");
    }
  }

  async function downloadOriginal() {
    try {
      const response = await api.get(`/media/${media.id}/original`, { responseType: "blob" });
      const objectUrl = URL.createObjectURL(response.data);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = media.filename;
      anchor.click();
      URL.revokeObjectURL(objectUrl);
    } catch {
      toast.error("Berkas asli tidak tersedia");
    }
  }

  async function deleteMedia() {
    try {
      await api.delete(`/media/${media.id}`);
      toast.success("Aset dihapus");
      onChanged();
      onClose();
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        const items = (error.response.data.pemakaian ?? []) as UsageItem[];
        const listing = items.slice(0, 5).map((item) => `• ${item.jenis}: ${item.judul} (${item.peran})`).join("\n");
        const confirmed = await confirm({
          judul: "Asset is in use",
          pesan: `Aset ini digunakan di ${items.length} tempat:\n\n${listing}${items.length > 5 ? `\n…dan ${items.length - 5} lainnya` : ""}\n\nMenghapusnya dapat mengosongkan gambar pada konten tersebut.`,
          teksSetuju: "Delete anyway",
          berbahaya: true,
        });
        if (!confirmed) return;
        try {
          await api.delete(`/media/${media.id}?paksa=true`);
          toast.success("Aset dihapus");
          onChanged();
          onClose();
        } catch (deleteError) {
          toast.error(getApiErrorMessage(deleteError));
        }
        return;
      }
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <div className={styles.overlay} role="presentation">
      <button type="button" className={styles.backdrop} onClick={onClose} aria-label="Close asset details" />
      <aside className={styles.panel} aria-label="Asset information">
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>Asset library</p>
            <h2 className={styles.title}>Asset details</h2>
          </div>
          <button type="button" onClick={onClose} className={styles.close} aria-label="Close">
            <X size={17} />
          </button>
        </header>

        <div className={styles.body}>
          <a className={styles.preview} href={imageUrl(media, "full")} target="_blank" rel="noreferrer" aria-label="Open full-size image">
            <img src={imageUrl(media, "large")} alt={form.alt || media.filename} />
          </a>

          <section className={styles.card} aria-labelledby="asset-information-title">
            <div>
              <h3 id="asset-information-title" className={styles.cardTitle}>Image information</h3>
              <p className={styles.hint}>Metadata ini dipakai bersama saat aset digunakan di artikel, halaman, produk, atau slider.</p>
            </div>
            <label className={styles.field}>
              Asset title
              <input value={form.title} onChange={(event) => change("title", event.target.value)} maxLength={200} className={styles.input} placeholder="Nama yang mudah dikenali" />
            </label>
            <label className={styles.field}>
              Alt text
              <textarea value={form.alt} onChange={(event) => change("alt", event.target.value)} maxLength={200} rows={2} className={styles.textarea} placeholder="Jelaskan isi gambar" />
            </label>
            <label className={styles.field}>
              Caption
              <textarea value={form.caption} onChange={(event) => change("caption", event.target.value)} maxLength={2000} rows={2} className={styles.textarea} placeholder="Keterangan untuk editor" />
            </label>
            <label className={styles.field}>
              Credit / source
              <input value={form.credit} onChange={(event) => change("credit", event.target.value)} maxLength={200} className={styles.input} placeholder="Fotografer atau sumber" />
            </label>
            <label className={styles.field}>
              Tags
              <input value={form.tags} onChange={(event) => change("tags", event.target.value)} className={styles.input} placeholder="kantor, kegiatan, produk" />
              <span>Pisahkan beberapa tag dengan koma.</span>
            </label>
            <button type="button" onClick={saveMetadata} disabled={!dirty || saving} className={styles.primary}>
              {saving ? "Saving…" : "Save details"}
            </button>
          </section>

          <section className={styles.card}>
            <div className={styles.cardHead}>
              <h3 className={styles.cardTitle}>Used in</h3>
              <span className={styles.count}>{usage.length} uses</span>
            </div>
            {loadingUsage ? <p className={styles.hint}>Loading asset usage…</p> : usage.length === 0 ? (
              <p className={styles.hint}>Aset ini belum digunakan di konten mana pun.</p>
            ) : (
              <ul className={styles.usageList}>
                {usage.map((item, index) => (
                  <li key={`${item.rute}-${item.peran}-${index}`} className={styles.usageItem}>
                    <div style={{ minWidth: 0 }}>
                      <Link to={item.rute} onClick={onClose} className={styles.usageLink}>{item.judul}</Link>
                      <span className={styles.usageMeta}>{item.jenis} · {item.peran}</span>
                    </div>
                    <ExternalLink size={13} className={styles.usageIcon} aria-hidden="true" />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={styles.card}>
            <h3 className={styles.cardTitle}>File information</h3>
            <dl className={styles.meta}>
              <dt>Original filename</dt><dd className={styles.mono} title={media.filename}>{media.filename}</dd>
              <dt>Dimensions</dt><dd>{media.width && media.height ? `${media.width} × ${media.height}px` : "—"}</dd>
              <dt>Size</dt><dd>{formatBytes(media.size)}</dd>
              <dt>Format</dt><dd>{media.mimeType ?? "image/webp"}</dd>
              <dt>Uploaded</dt><dd>{media.createdAt ? new Date(media.createdAt).toLocaleDateString("id-ID") : "—"}</dd>
              <dt>By</dt><dd>{media.uploadedBy?.name ?? "—"}</dd>
            </dl>
          </section>

          <section className={styles.card}>
            <h3 className={styles.cardTitle}>Image size URLs</h3>
            <div style={{ display: "grid", gap: 8 }}>
              {SIZE_OPTIONS.map((size) => (
                <div key={size} className={styles.urlRow}>
                  <span className={styles.urlLabel}>{size}</span>
                  <input readOnly value={imageUrl(media, size)} onFocus={(event) => event.target.select()} className={styles.urlInput} aria-label={`${size} URL`} />
                  <button type="button" onClick={() => copyUrl(imageUrl(media, size))} className={styles.ghost}>Copy</button>
                </div>
              ))}
            </div>
          </section>

          <footer className={styles.footer}>
            <button type="button" onClick={downloadOriginal} className={styles.ghost}>
              <Download size={14} /> Download original
            </button>
            <button type="button" onClick={deleteMedia} className={`${styles.ghost} ${styles.danger}`}>Delete asset</button>
          </footer>
        </div>
      </aside>
    </div>
  );
}

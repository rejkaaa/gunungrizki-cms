import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { Download, ExternalLink, X } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage } from "@/lib/api";
import { mediaUrl } from "./useMedia";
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
    <div className="fixed inset-0 z-50 flex justify-end overflow-hidden" role="presentation">
      <button type="button" className="absolute inset-0 bg-black/35" onClick={onClose} aria-label="Close asset details" />
      <aside className="relative flex h-full w-full min-w-0 max-w-[440px] flex-col overflow-x-hidden overflow-y-auto border-l border-slate-200 bg-white shadow-xl" aria-label="Asset information">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div>
            <p className="text-xs text-slate-500">Asset library</p>
            <h2 className="mt-0.5 text-base font-semibold text-slate-900">Asset details</h2>
          </div>
          <button type="button" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-md text-slate-600 hover:bg-slate-100" aria-label="Close">
            <X size={17} />
          </button>
        </header>

        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6 p-5">
          <div className="overflow-hidden rounded-md bg-slate-50">
            <a href={imageUrl(media, "full")} target="_blank" rel="noreferrer" aria-label="Open full-size image">
              <img src={imageUrl(media, "large")} alt={form.alt || media.filename} className="max-h-[300px] w-full object-contain" />
            </a>
          </div>

          <section className="grid gap-3" aria-labelledby="asset-information-title">
            <div>
              <h3 id="asset-information-title" className="text-sm font-semibold text-slate-900">Image information</h3>
              <p className="mt-1 text-xs leading-5 text-slate-600">Metadata ini dipakai bersama saat aset digunakan di artikel, halaman, produk, atau slider.</p>
            </div>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700">
              Asset title
              <input value={form.title} onChange={(event) => change("title", event.target.value)} maxLength={200} className="h-9 w-full min-w-0 rounded-md border border-slate-300 px-3 text-sm font-normal outline-none focus:border-indigo-500" placeholder="Nama yang mudah dikenali" />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700">
              Alt text
              <textarea value={form.alt} onChange={(event) => change("alt", event.target.value)} maxLength={200} rows={2} className="w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-normal outline-none focus:border-indigo-500" placeholder="Jelaskan isi gambar" />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700">
              Caption
              <textarea value={form.caption} onChange={(event) => change("caption", event.target.value)} maxLength={2000} rows={2} className="w-full min-w-0 max-w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-normal outline-none focus:border-indigo-500" placeholder="Keterangan untuk editor" />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700">
              Credit / source
              <input value={form.credit} onChange={(event) => change("credit", event.target.value)} maxLength={200} className="h-9 w-full min-w-0 rounded-md border border-slate-300 px-3 text-sm font-normal outline-none focus:border-indigo-500" placeholder="Fotografer atau sumber" />
            </label>
            <label className="grid gap-1.5 text-xs font-medium text-slate-700">
              Tags
              <input value={form.tags} onChange={(event) => change("tags", event.target.value)} className="h-9 w-full min-w-0 rounded-md border border-slate-300 px-3 text-sm font-normal outline-none focus:border-indigo-500" placeholder="kantor, kegiatan, produk" />
              <span className="font-normal text-slate-600">Pisahkan beberapa tag dengan koma.</span>
            </label>
            <button type="button" onClick={saveMetadata} disabled={!dirty || saving} className="h-9 rounded-md bg-[#2b388f] px-3 text-sm font-medium text-white hover:bg-[#222e7b] disabled:cursor-not-allowed disabled:opacity-50">
              {saving ? "Saving…" : "Save details"}
            </button>
          </section>

          <section className="border-t border-slate-200 pt-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Used in</h3>
              <span className="text-xs tabular-nums text-slate-600">{usage.length} uses</span>
            </div>
            {loadingUsage ? <p className="text-xs text-slate-600">Loading asset usage…</p> : usage.length === 0 ? (
              <p className="text-xs text-slate-600">Aset ini belum digunakan di konten mana pun.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {usage.map((item, index) => (
                  <li key={`${item.rute}-${item.peran}-${index}`} className="flex items-start justify-between gap-3 py-2.5 text-xs">
                    <div className="min-w-0">
                      <Link to={item.rute} onClick={onClose} className="block truncate font-medium text-[#2b388f] hover:underline">{item.judul}</Link>
                      <span className="mt-0.5 block text-slate-600">{item.jenis} · {item.peran}</span>
                    </div>
                    <ExternalLink size={13} className="mt-0.5 shrink-0 text-slate-500" aria-hidden="true" />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="border-t border-slate-200 pt-4">
            <h3 className="mb-2 text-sm font-semibold text-slate-900">File information</h3>
            <dl className="grid min-w-0 grid-cols-[minmax(0,95px)_minmax(0,1fr)] gap-x-3 gap-y-2 text-xs">
              <dt className="text-slate-600">Original filename</dt><dd className="min-w-0 truncate text-slate-800">{media.filename}</dd>
              <dt className="text-slate-600">Dimensions</dt><dd className="min-w-0 break-words text-slate-800">{media.width && media.height ? `${media.width} × ${media.height}px` : "—"}</dd>
              <dt className="text-slate-600">Size</dt><dd className="min-w-0 break-words text-slate-800">{formatBytes(media.size)}</dd>
              <dt className="text-slate-600">Format</dt><dd className="min-w-0 break-words text-slate-800">{media.mimeType ?? "image/webp"}</dd>
              <dt className="text-slate-600">Uploaded</dt><dd className="min-w-0 break-words text-slate-800">{media.createdAt ? new Date(media.createdAt).toLocaleDateString("id-ID") : "—"}</dd>
              <dt className="text-slate-600">By</dt><dd className="min-w-0 break-words text-slate-800">{media.uploadedBy?.name ?? "—"}</dd>
            </dl>
          </section>

          <section className="border-t border-slate-200 pt-4">
            <h3 className="mb-2 text-sm font-semibold text-slate-900">Image size URLs</h3>
            <div className="grid gap-2">
              {SIZE_OPTIONS.map((size) => (
                <div key={size} className="flex min-w-0 items-center gap-2">
                  <span className="w-14 shrink-0 text-xs capitalize text-slate-600">{size}</span>
                  <input readOnly value={imageUrl(media, size)} onFocus={(event) => event.target.select()} className="h-8 min-w-0 flex-1 rounded border border-slate-200 px-2 text-[11px] text-slate-700" />
                  <button type="button" onClick={() => copyUrl(imageUrl(media, size))} className="h-8 shrink-0 rounded border border-slate-300 px-2 text-xs text-slate-700 hover:bg-slate-50">Copy</button>
                </div>
              ))}
            </div>
          </section>

          <footer className="flex min-w-0 gap-2 border-t border-slate-200 pt-4">
            <button type="button" onClick={downloadOriginal} className="flex min-w-0 flex-1 flex-wrap items-center justify-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-center text-xs font-medium text-slate-800 hover:bg-slate-50">
              <Download size={14} /> Download original
            </button>
            <button type="button" onClick={deleteMedia} className="min-w-0 flex-1 break-words rounded-md border border-[#e5caca] px-3 py-2 text-center text-xs font-medium text-[#8c3636] hover:bg-[#fff8f8]">Delete asset</button>
          </footer>
        </div>
      </aside>
    </div>
  );
}

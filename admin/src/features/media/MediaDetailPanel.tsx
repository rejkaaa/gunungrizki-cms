import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { X } from 'lucide-react';
import { toast } from 'sonner';

import { api } from '../../lib/api';
import { getApiErrorMessage } from '../../lib/api';
import { mediaUrl } from './useMedia';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import type { Media } from '../posts/usePosts';

type Pemakaian = { jenis: string; judul: string; peran: string; rute: string };

type Props = {
  media: Media;
  onClose: () => void;
  onChanged: () => void; // dipanggil setelah alt disimpan / gambar dihapus (refresh grid)
};

const UKURAN = ['thumb', 'medium', 'large', 'full'] as const;

function urlUkuran(media: Media, ukuran: (typeof UKURAN)[number]) {
  return ukuran === 'full' ? mediaUrl(media) : mediaUrl(media, ukuran);
}

export function MediaDetailPanel({ media, onClose, onChanged }: Props) {
  const [alt, setAlt] = useState(media.alt ?? '');
  const [pemakaian, setPemakaian] = useState<Pemakaian[]>([]);
  const [memuatPakai, setMemuatPakai] = useState(true);
  const confirm = useConfirm();

  // Sinkronkan field saat gambar yang dipilih berganti
  useEffect(() => {
    setAlt(media.alt ?? '');
  }, [media.id, media.alt]);

  // Ambil daftar pemakaian (Bagian 2)
  useEffect(() => {
    let batal = false;
    setMemuatPakai(true);

    api
      .get(`/media/${media.id}/usage`)
      .then((r) => {
        if (!batal) setPemakaian(r.data.pemakaian);
      })
      .catch(() => {
        if (!batal) setPemakaian([]);
      })
      .finally(() => {
        if (!batal) setMemuatPakai(false);
      });

    return () => {
      batal = true;
    };
  }, [media.id]);

  // 2. Simpan teks alternatif (butuh PATCH /media/:id di backend)
  async function simpanAlt() {
    if (alt === (media.alt ?? '')) return; // tidak berubah, lewati
    try {
      await api.patch(`/media/${media.id}`, { alt });
      toast.success('Teks alternatif disimpan');
      onChanged();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  // 5. Salin URL (fungsi dari panduan)
  async function salinUrl(url: string) {
    await navigator.clipboard.writeText(url);
    toast.success('URL disalin');
  }

  // 6. Unduh berkas asli (endpoint terproteksi dari Bagian 1 — wajib lewat `api`)
  async function unduhAsli() {
    try {
      const r = await api.get(`/media/${media.id}/original`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(r.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = media.filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Berkas asli tidak tersedia');
    }
  }

  // 7. Hapus dengan alur konfirmasi 409 (Bagian 2.3)
  async function hapusMedia() {
    try {
      await api.delete(`/media/${media.id}`);
      toast.success('Gambar dihapus');
      onChanged();
      onClose();
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 409) {
        const data = err.response.data;

        const daftar = data.pemakaian
          .slice(0, 5)
          .map((p: Pemakaian) => `• ${p.jenis}: ${p.judul} (${p.peran})`)
          .join('\n');

        const sisa =
          data.pemakaian.length > 5
            ? `\n...dan ${data.pemakaian.length - 5} lainnya`
            : '';

        const setuju = await confirm({
          judul: 'Gambar sedang dipakai',
          pesan: `Gambar ini dipakai di ${data.pemakaian.length} tempat:\n\n${daftar}${sisa}\n\nMenghapusnya akan membuat konten tersebut kehilangan gambar.`,
          teksSetuju: 'Tetap hapus',
          berbahaya: true,
        });

        if (!setuju) return;

        try {
          await api.delete(`/media/${media.id}?paksa=true`);
          toast.success('Gambar dihapus');
          onChanged();
          onClose();
        } catch (err2) {
          toast.error(getApiErrorMessage(err2));
        }
        return;
      }

      toast.error(getApiErrorMessage(err));
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Overlay: klik untuk menutup */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      {/* Drawer */}
      <aside className="relative flex h-full w-full max-w-md flex-col overflow-y-auto bg-white shadow-xl">
        <header className="sticky top-0 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
          <h3 className="text-base font-semibold">Detail Gambar</h3>
          <button
            onClick={onClose}
            className="rounded p-1 hover:bg-slate-100"
            aria-label="Tutup"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-6 p-4">
          {/* 1. Pratinjau besar + tautan ke ukuran penuh */}
          <a href={urlUkuran(media, 'full')} target="_blank" rel="noreferrer">
            <img
              src={urlUkuran(media, 'large')}
              alt={media.alt ?? media.filename}
              className="w-full rounded-lg object-contain"
            />
          </a>

          {/* 2. Teks alternatif */}
          <div>
            <label className="block text-sm font-medium">Teks alternatif</label>
            <textarea
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              onBlur={simpanAlt}
              rows={2}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <p className="mt-1 text-xs text-slate-500">
              Dibaca oleh pembaca layar dan mesin pencari. Jelaskan isi gambar
              dalam satu kalimat.
            </p>
          </div>

          {/* 3. Informasi teknis */}
          <dl className="grid grid-cols-2 gap-y-1 text-sm">
            <dt className="text-slate-500">Nama asli</dt>
            <dd className="truncate">{media.filename}</dd>

            <dt className="text-slate-500">Dimensi</dt>
            <dd>
              {media.width} × {media.height}px
            </dd>

            <dt className="text-slate-500">Ukuran</dt>
            <dd>{media.size ? `${(media.size / 1024).toFixed(0)} KB` : '—'}</dd>

            <dt className="text-slate-500">Diunggah</dt>
            <dd>
              {media.createdAt
                ? new Date(media.createdAt).toLocaleDateString('id-ID')
                : '—'}
            </dd>

            <dt className="text-slate-500">Oleh</dt>
            <dd>{media.uploadedBy?.name ?? '—'}</dd>
          </dl>

          {/* 4. Daftar pemakaian */}
          <div>
            <h4 className="mb-1 text-sm font-medium">
              Dipakai di ({pemakaian.length})
            </h4>
            {memuatPakai ? (
              <p className="text-sm text-slate-400">Memuat…</p>
            ) : pemakaian.length === 0 ? (
              <p className="text-sm text-slate-500">Belum dipakai di mana pun.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {pemakaian.map((p, i) => (
                  <li key={i}>
                    <Link to={p.rute} className="text-brand-600 hover:underline">
                      {p.judul}
                    </Link>
                    <span className="text-slate-400">
                      {' '}
                      — {p.jenis} ({p.peran})
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 5. Empat tautan ukuran + salin */}
          <div>
            <h4 className="mb-1 text-sm font-medium">Tautan langsung</h4>
            <div className="space-y-1 text-sm">
              {UKURAN.map((ukuran) => (
                <div key={ukuran} className="flex items-center gap-2">
                  <span className="w-16 capitalize text-slate-500">{ukuran}</span>
                  <input
                    readOnly
                    value={urlUkuran(media, ukuran)}
                    className="flex-1 truncate rounded border border-slate-200 px-2 py-1 text-xs"
                    onFocus={(e) => e.target.select()}
                  />
                  <button
                    onClick={() => salinUrl(urlUkuran(media, ukuran))}
                    className="rounded bg-slate-100 px-2 py-1 text-xs hover:bg-slate-200"
                  >
                    Salin
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 6 & 7. Aksi */}
          <div className="flex gap-2 border-t border-slate-200 pt-4">
            <button
              onClick={unduhAsli}
              className="flex-1 rounded-md border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
            >
              Unduh asli
            </button>
            <button
              onClick={hapusMedia}
              className="flex-1 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
            >
              Hapus gambar
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}

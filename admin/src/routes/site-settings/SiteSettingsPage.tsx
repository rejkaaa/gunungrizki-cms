import { useEffect, useState } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { toast } from "sonner";
import { FeaturedImagePicker } from "@/components/media/FeaturedImagePicker";
import { SeoPreview } from "@/components/seo/SeoPreview";
import { getApiErrorMessage } from "@/lib/api";
import type { Media } from "@/features/posts/usePosts";
import {
  useSiteSettings,
  useUpdateSiteSettings,
} from "@/features/site-settings/useSiteSettings";
import s from "./SiteSettingsPage.module.css";

const DEFAULT_DESCRIPTION =
  "BPR Gunung Rizki: tabungan, deposito berjangka, dan kredit. Terdaftar dan diawasi OJK, simpanan dijamin LPS.";

export function SiteSettingsPage() {
  const { data, isLoading, isError, error, refetch } = useSiteSettings();
  const update = useUpdateSiteSettings();
  const [description, setDescription] = useState("");
  const [ogImage, setOgImage] = useState<Media | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!data || loaded) return;
    // Mengisi form dari data tersimpan sekali saja.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDescription(data.siteDescription ?? "");
    setOgImage(data.defaultOgImage);
    setLoaded(true);
  }, [data, loaded]);

  async function save() {
    try {
      await update.mutateAsync({
        siteDescription: description.trim() || null,
        defaultOgImageId: ogImage?.id ?? null,
      });
      setDirty(false);
      toast.success("Pengaturan SEO situs tersimpan");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  if (isLoading) {
    return (
      <div className={s.page}>
        <p className={s.state}>
          <LoaderCircle size={16} className="animate-spin" /> Memuat pengaturan…
        </p>
      </div>
    );
  }
  if (isError) {
    return (
      <div className={s.page}>
        <div className={s.error} role="alert">
          <p>{getApiErrorMessage(error)}</p>
          <button type="button" className={s.save} onClick={() => void refetch()}>
            Coba lagi
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={s.page}>
      <div className={s.workspace}>
        <header>
          <h1 className={s.heading}>Pengaturan SEO situs</h1>
          <p className={s.summary}>
            Berlaku untuk seluruh situs publik. Artikel, halaman, dan kategori yang punya
            pengaturan sendiri tetap memakai pengaturannya.
          </p>
        </header>

        <div className={s.grid}>
          <section className={s.panel} aria-label="Pengaturan">
            <div className={s.panelBody}>
              <label className={s.field}>
                <span className={s.label}>Deskripsi situs</span>
                <textarea
                  className={s.textarea}
                  rows={3}
                  maxLength={160}
                  value={description}
                  placeholder="Kosong = memakai deskripsi bawaan situs"
                  onChange={(event) => {
                    setDescription(event.target.value);
                    setDirty(true);
                  }}
                />
                <span className={`${s.counter} ${description.length > 145 ? s.counterWarning : ""}`}>
                  {description.length}/160 karakter
                </span>
                <span className={s.helper}>
                  Tampil di Google untuk beranda dan halaman yang belum punya deskripsi sendiri.
                </span>
              </label>

              <div className={s.field}>
                <span className={s.label}>Gambar bagikan bawaan</span>
                <FeaturedImagePicker
                  value={ogImage}
                  onChange={(value) => {
                    setOgImage(value);
                    setDirty(true);
                  }}
                />
                <span className={s.helper}>
                  Tampil saat tautan dibagikan di WhatsApp atau Facebook bila halaman tidak punya
                  gambar sendiri. Ukuran disarankan 1200×630 px.
                </span>
              </div>
            </div>
            <div className={s.footer}>
              {dirty && <span className={s.state}>Ada perubahan belum disimpan</span>}
              <button
                type="button"
                className={s.save}
                onClick={() => void save()}
                disabled={update.isPending || !dirty}
              >
                {update.isPending ? (
                  <LoaderCircle size={14} className="animate-spin" />
                ) : (
                  <Save size={14} />
                )}
                Simpan pengaturan
              </button>
            </div>
          </section>

          <aside className={`${s.panel} ${s.side}`} aria-label="Pratinjau">
            <div className={s.panelHeader}>
              <h2 className={s.panelTitle}>Pratinjau beranda</h2>
            </div>
            <div className={s.panelBody}>
              <SeoPreview
                breadcrumb="gunungrizki.co.id"
                title="BPR Gunung Rizki — Tabungan, Deposito, dan Kredit"
                description={description.trim() || DEFAULT_DESCRIPTION}
                image={ogImage}
                imageFallbackText="Belum ada gambar bagikan"
              />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

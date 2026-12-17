import { useState } from "react";
import { CircleAlert, GripVertical, ImagePlus, LoaderCircle, RotateCcw } from "lucide-react";
import {
  useSliders,
  useCreateSlider,
  useReorderSliders,
} from "@/features/sliders/useSliders";
import { MediaDialog } from "@/components/media/FeaturedImagePicker";
import { getApiErrorMessage } from "@/lib/api";
import { mediaUrl } from "@/features/media/useMedia";
import { KartuSlider } from "./KartuSlider";
import { toast } from "sonner";
import s from "./SliderListPage.module.css";

const ANGKA = new Intl.NumberFormat("id-ID");

export function SliderListPage() {
  const {
    data: sliders,
    isLoading,
    isError,
    error,
    refetch,
  } = useSliders();
  const createSlider = useCreateSlider();
  const reorder = useReorderSliders();
  const [bukaMedia, setBukaMedia] = useState(false);
  const [dipilihId, setDipilihId] = useState<string | null>(null);

  function geser(index: number, arah: -1 | 1) {
    if (!sliders || reorder.isPending) return;

    const tujuan = index + arah;
    if (tujuan < 0 || tujuan >= sliders.length) return;

    const baru = [...sliders];
    [baru[index], baru[tujuan]] = [baru[tujuan], baru[index]];
    reorder.mutate(baru.map((slider) => slider.id));
  }

  const [dragId, setDragId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{ id: string; after: boolean } | null>(null);

  function jatuhkan() {
    if (!sliders || !dragId || !dropTarget || reorder.isPending) return;
    const asal = sliders.findIndex((slider) => slider.id === dragId);
    const sisa = sliders.filter((slider) => slider.id !== dragId);
    let tujuan = sisa.findIndex((slider) => slider.id === dropTarget.id);
    if (asal < 0 || tujuan < 0) return;
    if (dropTarget.after) tujuan += 1;
    sisa.splice(tujuan, 0, sliders[asal]);
    if (sisa.every((slider, index) => slider.id === sliders[index].id)) return;
    reorder.mutate(sisa.map((slider) => slider.id));
  }

  const semuaSlider = sliders ?? [];
  const jumlahAktif = semuaSlider.filter((slider) => slider.isActive).length;
  const jumlahNonaktif = semuaSlider.length - jumlahAktif;
  const indexDipilih = Math.max(0, semuaSlider.findIndex((slider) => slider.id === dipilihId));
  const sliderDipilih = semuaSlider[indexDipilih];

  return (
    <main className={s.page} data-ui="slider-manager">
      <div className={s.workspace}>
        <header className={s.header}>
          <div className={s.headerCopy}>
            <p className={s.eyebrow}>Home / Media</p>
            <h1>Homepage slider</h1>
            <p>Atur banner, teks, tautan, dan urutan tampil di bagian atas website.</p>
          </div>
          <button
            type="button"
            onClick={() => setBukaMedia(true)}
            disabled={createSlider.isPending}
            className={s.addButton}
          >
            {createSlider.isPending
              ? <LoaderCircle size={16} className={s.spinner} aria-hidden="true" />
              : <ImagePlus size={16} aria-hidden="true" />}
            {createSlider.isPending ? "Adding..." : "Add banner"}
          </button>
        </header>

        {semuaSlider.length > 0 && jumlahAktif === 0 && !isLoading && !isError && (
          <aside className={s.warning} role="status">
            <CircleAlert size={17} aria-hidden="true" />
            <p><strong>All banners are hidden.</strong> Slider tidak akan tampil di beranda sampai banner diaktifkan.</p>
          </aside>
        )}

        <section className={s.sheet} aria-labelledby="banner-list-heading">
          <h2 id="banner-list-heading" className={s.srOnly}>Active banners and drafts</h2>
          <div className={s.summary} aria-label="Homepage slider overview">
            <div className={s.summaryItem}>
              <span className={s.summaryLabel}>Total banners</span>
              <strong>{isLoading ? "—" : ANGKA.format(semuaSlider.length)}</strong>
            </div>
            <div className={s.summaryItem}>
              <span className={s.summaryLabel}>Active</span>
              <strong className={s.activeValue}>{isLoading ? "—" : ANGKA.format(jumlahAktif)}</strong>
            </div>
            <div className={s.summaryItem}>
              <span className={s.summaryLabel}>Hidden</span>
              <strong className={s.hiddenValue}>{isLoading ? "—" : ANGKA.format(jumlahNonaktif)}</strong>
            </div>
            <p className={s.summaryNote}>Pilih banner di kiri. Seret untuk mengubah urutan, atau pakai panah di atas.</p>
          </div>

          {isLoading && (
            <div className={s.state} role="status" aria-live="polite">
              <span className={s.loadingMark} aria-hidden="true" />
              <p>Loading homepage banners...</p>
            </div>
          )}

          {isError && (
            <div className={s.state} role="alert">
              <p>{getApiErrorMessage(error)}</p>
              <button type="button" onClick={() => void refetch()} className={s.retryButton}>
                <RotateCcw size={14} aria-hidden="true" />
                Retry
              </button>
            </div>
          )}

          {!isLoading && !isError && semuaSlider.length === 0 && (
            <div className={s.emptyState}>
              <div className={s.emptyIcon}><ImagePlus size={22} aria-hidden="true" /></div>
              <h3>No homepage banners yet</h3>
              <p>Tambahkan gambar dari pustaka media untuk mulai menyusun slider.</p>
              <button type="button" onClick={() => setBukaMedia(true)} className={s.emptyButton}>
                <ImagePlus size={15} aria-hidden="true" />
                Add first banner
              </button>
            </div>
          )}

          {!isLoading && !isError && sliderDipilih && (
            <div className={s.split}>
              <ul className={s.bannerList} aria-label="Banner list">
                {semuaSlider.map((slider, index) => (
                  <li
                    key={slider.id}
                    draggable={!reorder.isPending}
                    className={`${s.bannerRow} ${dragId === slider.id ? s.bannerDragging : ""} ${dropTarget?.id === slider.id ? (dropTarget.after ? s.dropAfter : s.dropBefore) : ""}`}
                    onDragStart={(event) => {
                      setDragId(slider.id);
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", slider.id);
                    }}
                    onDragOver={(event) => {
                      if (!dragId || dragId === slider.id) return;
                      event.preventDefault();
                      const rect = event.currentTarget.getBoundingClientRect();
                      setDropTarget({ id: slider.id, after: event.clientY > rect.top + rect.height / 2 });
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      jatuhkan();
                      setDragId(null);
                      setDropTarget(null);
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setDropTarget(null);
                    }}
                  >
                    <button
                      type="button"
                      aria-current={slider.id === sliderDipilih.id ? "true" : undefined}
                      className={s.bannerItem}
                      onClick={() => setDipilihId(slider.id)}
                    >
                      <GripVertical size={15} className={s.bannerGrip} aria-hidden="true" />
                      <span className={s.bannerThumb}>
                        <img src={mediaUrl(slider.image, "thumb")} alt="" loading="lazy" />
                        <span className={s.bannerNumber}>{String(index + 1).padStart(2, "0")}</span>
                      </span>
                      <span className={s.bannerCopy}>
                        <span className={s.bannerTitle}>{slider.title || "(Tanpa judul)"}</span>
                        <span className={s.bannerFile}>{slider.image.filename}</span>
                        <span className={`${s.bannerStatus} ${slider.isActive ? s.bannerActive : s.bannerHidden}`}>
                          <span className={s.bannerDot} aria-hidden="true" />
                          {slider.isActive ? "Active" : "Hidden"}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <ol className={s.sliderList}>
                <KartuSlider
                  key={sliderDipilih.id}
                  slider={sliderDipilih}
                  index={indexDipilih}
                  total={semuaSlider.length}
                  onGeser={geser}
                  isReordering={reorder.isPending}
                />
              </ol>
            </div>
          )}
        </section>
      </div>

      {bukaMedia && (
        <MediaDialog
          onClose={() => setBukaMedia(false)}
          onSelect={async (media) => {
            setBukaMedia(false);

            try {
              const baru = await createSlider.mutateAsync({ imageId: media.id });
              if (baru?.id) setDipilihId(baru.id);
              toast.success("Slider berhasil dibuat");
            } catch (err) {
              toast.error(getApiErrorMessage(err));
            }
          }}
        />
      )}
    </main>
  );
}

import { useState } from "react";
import { CircleAlert, ImagePlus, Layers3, LoaderCircle, RotateCcw } from "lucide-react";
import {
  useSliders,
  useCreateSlider,
  useReorderSliders,
} from "@/features/sliders/useSliders";
import { MediaDialog } from "@/components/media/FeaturedImagePicker";
import { getApiErrorMessage } from "@/lib/api";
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

  function geser(index: number, arah: -1 | 1) {
    if (!sliders || reorder.isPending) return;

    const tujuan = index + arah;
    if (tujuan < 0 || tujuan >= sliders.length) return;

    const baru = [...sliders];
    [baru[index], baru[tujuan]] = [baru[tujuan], baru[index]];
    reorder.mutate(baru.map((slider) => slider.id));
  }

  const semuaSlider = sliders ?? [];
  const jumlahAktif = semuaSlider.filter((slider) => slider.isActive).length;
  const jumlahNonaktif = semuaSlider.length - jumlahAktif;

  return (
    <main className={s.page} data-ui="slider-manager">
      <div className={s.workspace}>
        <header className={s.header}>
          <div className={s.headerIcon} aria-hidden="true">
            <Layers3 size={21} />
          </div>
          <div className={s.headerCopy}>
            <p className={s.eyebrow}>Konten beranda / Media</p>
            <h1>Slider Beranda</h1>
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
            {createSlider.isPending ? "Menambahkan..." : "Tambah banner"}
          </button>
        </header>

        <section className={s.summary} aria-label="Ringkasan slider beranda">
          <div className={s.summaryItem}>
            <span className={s.summaryLabel}>Total banner</span>
            <strong>{isLoading ? "—" : ANGKA.format(semuaSlider.length)}</strong>
          </div>
          <div className={s.summaryItem}>
            <span className={s.summaryLabel}>Tayang</span>
            <strong className={s.activeValue}>{isLoading ? "—" : ANGKA.format(jumlahAktif)}</strong>
          </div>
          <div className={s.summaryItem}>
            <span className={s.summaryLabel}>Disembunyikan</span>
            <strong className={s.hiddenValue}>{isLoading ? "—" : ANGKA.format(jumlahNonaktif)}</strong>
          </div>
          <p className={s.summaryNote}>Gunakan panah untuk mengubah urutan banner.</p>
        </section>

        {semuaSlider.length > 0 && jumlahAktif === 0 && !isLoading && !isError && (
          <aside className={s.warning} role="status">
            <CircleAlert size={17} aria-hidden="true" />
            <p><strong>Semua banner disembunyikan.</strong> Slider tidak akan tampil di beranda sampai banner diaktifkan.</p>
          </aside>
        )}

        <section className={s.bannerWorkspace} aria-labelledby="banner-list-heading">
          <div className={s.sectionHeader}>
            <div>
              <span className={s.sectionEyebrow}>Susunan publik</span>
              <h2 id="banner-list-heading">Banner aktif dan draf</h2>
            </div>
            {sliders && sliders.length > 0 && (
              <span className={s.countLabel}>{ANGKA.format(sliders.length)} banner</span>
            )}
          </div>

          {isLoading && (
            <div className={s.state} role="status" aria-live="polite">
              <span className={s.loadingMark} aria-hidden="true" />
              <p>Memuat banner beranda...</p>
            </div>
          )}

          {isError && (
            <div className={s.state} role="alert">
              <p>{getApiErrorMessage(error)}</p>
              <button type="button" onClick={() => void refetch()} className={s.retryButton}>
                <RotateCcw size={14} aria-hidden="true" />
                Coba lagi
              </button>
            </div>
          )}

          {!isLoading && !isError && semuaSlider.length === 0 && (
            <div className={s.emptyState}>
              <div className={s.emptyIcon}><ImagePlus size={22} aria-hidden="true" /></div>
              <h3>Belum ada banner beranda</h3>
              <p>Tambahkan gambar dari pustaka media untuk mulai menyusun slider.</p>
              <button type="button" onClick={() => setBukaMedia(true)} className={s.emptyButton}>
                <ImagePlus size={15} aria-hidden="true" />
                Tambah banner pertama
              </button>
            </div>
          )}

          {!isLoading && !isError && semuaSlider.length > 0 && (
            <ol className={s.sliderList}>
              {semuaSlider.map((slider, index) => (
                <KartuSlider
                  key={slider.id}
                  slider={slider}
                  index={index}
                  total={semuaSlider.length}
                  onGeser={geser}
                  isReordering={reorder.isPending}
                />
              ))}
            </ol>
          )}
        </section>
      </div>

      {bukaMedia && (
        <MediaDialog
          onClose={() => setBukaMedia(false)}
          onSelect={async (media) => {
            setBukaMedia(false);

            try {
              await createSlider.mutateAsync({ imageId: media.id });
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

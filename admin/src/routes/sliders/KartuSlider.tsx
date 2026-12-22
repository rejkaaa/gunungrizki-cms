import { useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  ImagePlus,
  LoaderCircle,
  Monitor,
  RefreshCw,
  Smartphone,
  Trash2,
} from "lucide-react";
import {
  useUpdateSlider,
  useDeleteSlider,
  type Slider,
} from "@/features/sliders/useSliders";
import { MediaDialog } from "@/components/media/FeaturedImagePicker";
import { mediaUrl } from "@/features/media/useMedia";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import s from "./KartuSlider.module.css";

type Props = {
  slider: Slider;
  index: number;
  total: number;
  onGeser: (index: number, arah: -1 | 1) => void;
  isReordering: boolean;
};

export function KartuSlider({
  slider,
  index,
  total,
  onGeser,
  isReordering,
}: Props) {
  const updateSlider = useUpdateSlider();
  const deleteSlider = useDeleteSlider();
  const [deviceTab, setDeviceTab] = useState<"desktop" | "mobile">("desktop");
  const [mediaTarget, setMediaTarget] = useState<"desktop" | "mobile" | null>(null);
  const confirm = useConfirm();
  const [title, setTitle] = useState(slider.title ?? "");
  const [subtitle, setSubtitle] = useState(slider.subtitle ?? "");
  const [description, setDescription] = useState(slider.description ?? "");
  const [linkUrl, setLinkUrl] = useState(slider.linkUrl ?? "");
  const [linkText, setLinkText] = useState(slider.linkText ?? "");

  useEffect(() => {
    setTitle(slider.title ?? "");
    setSubtitle(slider.subtitle ?? "");
    setDescription(slider.description ?? "");
    setLinkUrl(slider.linkUrl ?? "");
    setLinkText(slider.linkText ?? "");
  }, [slider.id, slider.title, slider.subtitle, slider.description, slider.linkUrl, slider.linkText]);

  async function simpan(payload: Record<string, unknown>) {
    try {
      await updateSlider.mutateAsync({ id: slider.id, ...payload });
      return true;
    } catch (err) {
      toast.error(getApiErrorMessage(err));
      return false;
    }
  }

  function simpanJikaBerubah(
    field: "title" | "subtitle" | "description" | "linkUrl" | "linkText",
    nilai: string,
  ) {
    const lama = slider[field] ?? "";
    if (nilai === lama) return;
    void simpan({ [field]: nilai || null });
  }

  async function hapus() {
    const setuju = await confirm({
      judul: "Delete banner",
      pesan: "Banner ini akan dihapus dari beranda secara permanen.",
      teksSetuju: "Delete",
      berbahaya: true,
    });

    if (!setuju) return;

    try {
      await deleteSlider.mutateAsync(slider.id);
      toast.success("Banner dihapus");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function hapusGambarMobile() {
    const setuju = await confirm({
      judul: "Delete mobile banner",
      pesan:
        "Banner versi mobile akan dihapus dan tampilan di perangkat mobile akan otomatis kembali menggunakan banner desktop.",
      teksSetuju: "Delete",
      berbahaya: true,
    });

    if (!setuju) return;

    try {
      await updateSlider.mutateAsync({ id: slider.id, mobileImageId: null });
      toast.success("Banner mobile dihapus, beralih ke fallback desktop");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function ubahStatus() {
    const aktifBaru = !slider.isActive;
    const berhasil = await simpan({ isActive: aktifBaru });
    if (!berhasil) return;
    toast.success(aktifBaru ? "Banner ditampilkan" : "Banner disembunyikan");
  }

  const nomorUrut = String(index + 1).padStart(2, "0");
  const sedangSimpan = updateSlider.isPending;

  return (
    <li className={`${s.card} ${slider.isActive ? "" : s.cardInactive}`}>
      <div className={s.cardBody}>
        <div className={s.previewColumn}>
          <div className={s.deviceTabs} role="tablist" aria-label="Choose banner format">
            <button
              type="button"
              role="tab"
              aria-selected={deviceTab === "desktop"}
              className={`${s.deviceTab} ${deviceTab === "desktop" ? s.deviceTabActive : ""}`}
              onClick={() => setDeviceTab("desktop")}
            >
              <Monitor size={13} aria-hidden="true" />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={deviceTab === "mobile"}
              className={`${s.deviceTab} ${deviceTab === "mobile" ? s.deviceTabActive : ""}`}
              onClick={() => setDeviceTab("mobile")}
            >
              <Smartphone size={13} aria-hidden="true" />
              <span>Mobile</span>
              {slider.mobileImage ? (
                <span
                  className={s.deviceTabDot}
                  title="Mobile banner active"
                  aria-label="Mobile banner set"
                />
              ) : null}
            </button>
          </div>

          {deviceTab === "desktop" ? (
            <>
              <div className={`${s.previewFrame} ${s.previewFrameDesktop}`}>
                <img
                  src={mediaUrl(slider.image, "medium")}
                  alt={slider.image.alt ?? ""}
                />
                <span className={s.previewOrder}>SLIDE {nomorUrut}</span>
                <span
                  className={`${s.previewStatus} ${
                    slider.isActive ? s.previewStatusActive : s.previewStatusHidden
                  }`}
                >
                  <span aria-hidden="true" />
                  {slider.isActive ? "Active" : "Hidden"}
                </span>
                <span className={s.deviceBadge}>Desktop 16:9</span>
              </div>
              <button
                type="button"
                onClick={() => setMediaTarget("desktop")}
                className={s.changeImageButton}
              >
                <RefreshCw size={13} aria-hidden="true" />
                Change desktop image
              </button>
              <p className={s.filename} title={slider.image.filename}>
                {slider.image.filename}
              </p>
            </>
          ) : (
            <>
              {slider.mobileImage ? (
                <>
                  <div className={`${s.previewFrame} ${s.previewFrameMobile}`}>
                    <img
                      src={mediaUrl(slider.mobileImage, "medium")}
                      alt={slider.mobileImage.alt ?? ""}
                    />
                    <span className={s.previewOrder}>SLIDE {nomorUrut}</span>
                    <span
                      className={`${s.previewStatus} ${
                        slider.isActive
                          ? s.previewStatusActive
                          : s.previewStatusHidden
                      }`}
                    >
                      <span aria-hidden="true" />
                      {slider.isActive ? "Active" : "Hidden"}
                    </span>
                    <span className={s.deviceBadge}>Mobile Portrait</span>
                  </div>
                  <div className={s.mobileActionRow}>
                    <button
                      type="button"
                      onClick={() => setMediaTarget("mobile")}
                      className={s.changeImageButton}
                    >
                      <RefreshCw size={13} aria-hidden="true" />
                      Change mobile image
                    </button>
                    <button
                      type="button"
                      onClick={() => void hapusGambarMobile()}
                      disabled={sedangSimpan}
                      title="Remove mobile banner and use desktop banner"
                      className={s.removeMobileButton}
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                  <p className={s.filename} title={slider.mobileImage.filename}>
                    {slider.mobileImage.filename}
                  </p>
                </>
              ) : (
                <>
                  <div className={`${s.previewFrame} ${s.previewFrameEmptyMobile}`}>
                    <div className={s.emptyMobileContent}>
                      <Smartphone size={26} className={s.emptyMobileIcon} aria-hidden="true" />
                      <strong>No mobile banner</strong>
                      <p>Otomatis memakai banner desktop saat dibuka di HP atau tablet.</p>
                    </div>
                    <span className={s.deviceBadge}>Fallback Desktop</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMediaTarget("mobile")}
                    className={`${s.changeImageButton} ${s.addMobileButton}`}
                  >
                    <ImagePlus size={13} aria-hidden="true" />
                    Choose mobile image
                  </button>
                  <p
                    className={s.filename}
                    title={`Fallback: ${slider.image.filename}`}
                  >
                    Fallback: {slider.image.filename}
                  </p>
                </>
              )}
            </>
          )}
        </div>

        <div className={s.editorFields}>
          <div className={s.editorHeading}>
            <div>
              <span className={s.editorEyebrow}>Banner content</span>
              <h3>Text and links</h3>
            </div>
            <span className={s.saveState} role="status" aria-live="polite">
              {sedangSimpan ? (
                <>
                  <LoaderCircle size={12} className={s.spinner} aria-hidden="true" /> Saving
                </>
              ) : (
                "Saves when you leave the field"
              )}
            </span>
          </div>

          <label className={s.field} htmlFor={`slider-title-${slider.id}`}>
            <span>Title</span>
            <input
              id={`slider-title-${slider.id}`}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              onBlur={() => simpanJikaBerubah("title", title)}
              placeholder="Kosongkan untuk menampilkan gambar saja"
              autoComplete="off"
            />
          </label>

          <label className={s.field} htmlFor={`slider-subtitle-${slider.id}`}>
            <span>Subtitle</span>
            <input
              id={`slider-subtitle-${slider.id}`}
              value={subtitle}
              onChange={(event) => setSubtitle(event.target.value)}
              onBlur={() => simpanJikaBerubah("subtitle", subtitle)}
              placeholder="Teks pendukung untuk banner"
              autoComplete="off"
            />
          </label>

          <label className={s.field} htmlFor={`slider-description-${slider.id}`}>
            <span>Description</span>
            <textarea
              id={`slider-description-${slider.id}`}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              onBlur={() => simpanJikaBerubah("description", description)}
              placeholder="Kalimat singkat di bawah subtitle (opsional)"
              maxLength={300}
              rows={3}
            />
          </label>

          <div className={s.linkFields}>
            <label className={s.field} htmlFor={`slider-link-${slider.id}`}>
              <span>Button link</span>
              <input
                id={`slider-link-${slider.id}`}
                value={linkUrl}
                onChange={(event) => setLinkUrl(event.target.value)}
                onBlur={() => simpanJikaBerubah("linkUrl", linkUrl)}
                placeholder="/produk/tabungan-rizki"
                autoComplete="off"
              />
            </label>

            <label className={s.field} htmlFor={`slider-link-text-${slider.id}`}>
              <span>Button text</span>
              <input
                id={`slider-link-text-${slider.id}`}
                value={linkText}
                onChange={(event) => setLinkText(event.target.value)}
                onBlur={() => simpanJikaBerubah("linkText", linkText)}
                placeholder="Selengkapnya"
                autoComplete="off"
              />
            </label>
          </div>
        </div>

        <aside className={s.controls} aria-label={`Actions for slide ${index + 1}`}>
          <div className={s.orderGroup}>
            <span className={s.orderLabel}>Order</span>
            <strong className={s.orderNumber}>{nomorUrut}</strong>
            <div className={s.orderButtons}>
              <button
                type="button"
                onClick={() => onGeser(index, -1)}
                disabled={index === 0 || isReordering}
                title="Move up"
                aria-label={`Move banner ${index + 1} up`}
                className={s.iconButton}
              >
                <ChevronUp size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onGeser(index, 1)}
                disabled={index === total - 1 || isReordering}
                title="Move down"
                aria-label={`Move banner ${index + 1} down`}
                className={s.iconButton}
              >
                <ChevronDown size={16} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className={s.controlDivider} />

          <button
            type="button"
            onClick={() => void ubahStatus()}
            disabled={sedangSimpan}
            role="switch"
            aria-checked={slider.isActive}
            aria-label={slider.isActive ? "Hide banner" : "Show banner"}
            className={`${s.visibilityButton} ${s.switchButton}`}
          >
            <span className={`${s.switchTrack} ${slider.isActive ? s.switchOn : ""}`} aria-hidden="true">
              <i />
            </span>
            <span>Active</span>
          </button>

          <button
            type="button"
            onClick={() => void hapus()}
            disabled={deleteSlider.isPending}
            className={s.deleteButton}
            aria-label={`Delete banner ${index + 1}`}
          >
            <Trash2 size={15} aria-hidden="true" />
            <span>Delete</span>
          </button>
        </aside>
      </div>

      <footer className={s.cardFooter}>
        <span>
          <span className={s.footerDot} aria-hidden="true" /> Order {index + 1} of {total}
        </span>
        <span>
          {slider.mobileImage
            ? "Banner desktop dan mobile terpasang"
            : "Banner desktop terpasang (fallback mobile)"}
        </span>
      </footer>

      {mediaTarget && (
        <MediaDialog
          onClose={() => setMediaTarget(null)}
          onSelect={(media) => {
            const target = mediaTarget;
            setMediaTarget(null);
            if (target === "desktop") {
              void simpan({ imageId: media.id });
            } else {
              void simpan({ mobileImageId: media.id });
            }
          }}
        />
      )}
    </li>
  );
}

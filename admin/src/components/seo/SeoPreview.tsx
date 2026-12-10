import { mediaUrl } from "@/features/media/useMedia";
import type { Media } from "@/features/posts/usePosts";
import s from "./Seo.module.css";

type Props = {
  /** Contoh: "gunungrizki.co.id › produk › tabungan" */
  breadcrumb: string;
  title: string;
  description: string;
  image?: Media | null;
  /** Teks di kotak gambar bila belum ada gambar. */
  imageFallbackText?: string;
};

export function SeoPreview({ breadcrumb, title, description, image, imageFallbackText }: Props) {
  const domain = breadcrumb.split(" › ")[0];
  return (
    <div className={s.preview}>
      <div>
        <p className={s.previewLabel}>Tampilan di Google</p>
        <div className={s.google}>
          <span className={s.gUrl}>{breadcrumb}</span>
          <span className={s.gTitle}>{title}</span>
          <span className={s.gDesc}>{description}</span>
        </div>
      </div>
      <div>
        <p className={s.previewLabel}>Tampilan saat dibagikan</p>
        <div className={s.social}>
          <div className={s.sImage}>
            {image ? (
              <img src={mediaUrl(image, "medium")} alt="" />
            ) : (
              <span>{imageFallbackText ?? "Belum ada gambar"}</span>
            )}
          </div>
          <div className={s.sBody}>
            <span className={s.sDomain}>{domain}</span>
            <span className={s.sTitle}>{title}</span>
            <span className={s.sDesc}>{description}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

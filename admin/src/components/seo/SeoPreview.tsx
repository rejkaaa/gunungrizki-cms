import { useState } from "react";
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

function Tabs<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <div className={s.seg} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function SeoPreview({ breadcrumb, title, description, image, imageFallbackText }: Props) {
  const [mode, setMode] = useState<"google" | "share">("google");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const domain = breadcrumb.split(" › ")[0];
  return (
    <div className={s.preview}>
      <div className={s.previewBar}>
        <Tabs
          label="Preview type"
          value={mode}
          onChange={setMode}
          options={[
            { value: "google", label: "Google" },
            { value: "share", label: "Share" },
          ]}
        />
        {mode === "google" && (
          <Tabs
            label="Device"
            value={device}
            onChange={setDevice}
            options={[
              { value: "desktop", label: "Desktop" },
              { value: "mobile", label: "Mobile" },
            ]}
          />
        )}
      </div>
      {mode === "google" ? (
        <div className={`${s.google} ${device === "mobile" ? s.googleMobile : ""}`}>
          <div className={s.gSite}>
            <span className={s.gFav} aria-hidden>
              {domain.slice(0, 2).toUpperCase()}
            </span>
            <span className={s.gUrl}>{breadcrumb}</span>
          </div>
          <span className={s.gTitle}>{title}</span>
          <span className={s.gDesc}>{description}</span>
        </div>
      ) : (
        <div className={s.social}>
          <div className={s.sImage}>
            {image ? (
              <img src={mediaUrl(image, "medium")} alt="" />
            ) : (
              <span>{imageFallbackText ?? "No image yet"}</span>
            )}
          </div>
          <div className={s.sBody}>
            <span className={s.sDomain}>{domain}</span>
            <span className={s.sTitle}>{title}</span>
            <span className={s.sDesc}>{description}</span>
          </div>
        </div>
      )}
    </div>
  );
}

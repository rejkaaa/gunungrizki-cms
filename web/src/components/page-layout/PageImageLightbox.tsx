"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { lockSmoothScroll } from "../../lib/smooth-scroll";
import styles from "./PageLayoutRenderer.module.css";

/* eslint-disable @next/next/no-img-element -- Uses generated media variants and avoids a second optimization pass. */

type PageImageLightboxProps = {
  src: string;
  alt: string;
  className: string;
  style: CSSProperties;
};

export function PageImageLightbox({
  src,
  alt,
  className,
  style,
}: PageImageLightboxProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    const unlockScroll = lockSmoothScroll();
    root.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      root.style.overflow = previousOverflow;
      unlockScroll();
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className={styles.imageTrigger}
        aria-label={alt ? `Perbesar gambar: ${alt}` : "Perbesar gambar"}
        onClick={() => setOpen(true)}
      >
        <img src={src} alt={alt} className={className} style={style} />
      </button>
      {open && (
        <div
          className={styles.lightboxBackdrop}
          data-lenis-prevent
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div
            className={styles.lightboxDialog}
            role="dialog"
            aria-modal="true"
            aria-label={alt || "Pratinjau gambar"}
          >
            <button
              type="button"
              className={styles.lightboxClose}
              aria-label="Tutup gambar"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
            <img
              src={src}
              alt={alt}
              className={styles.lightboxImage}
              style={{ ...style, objectFit: "contain", transform: "none", opacity: 1, borderRadius: 0 }}
            />
          </div>
        </div>
      )}
    </>
  );
}

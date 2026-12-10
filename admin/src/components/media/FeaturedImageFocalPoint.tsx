import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { Crosshair, RotateCcw, X } from "lucide-react";
import s from "./FeaturedImageFocalPoint.module.css";
import { mediaUrl } from "@/features/media/useMedia";
import type { Media } from "@/features/posts/usePosts";

type Props = {
  media: Media;
  focalX: number;
  focalY: number;
  onChange: (x: number, y: number) => void;
  mode?: "article" | "category";
};

export function FeaturedImageFocalPoint({ media, focalX, focalY, onChange, mode = "article" }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const titleId = useId();
  const helpId = useId();
  const xInputId = useId();
  const yInputId = useId();
  const x = Number.isFinite(focalX) ? Math.min(100, Math.max(0, focalX)) : 50;
  const y = Number.isFinite(focalY) ? Math.min(100, Math.max(0, focalY)) : 50;
  const position = `${x}% ${y}%`;
  const src = mediaUrl(media, "large");
  const isCategory = mode === "category";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  function focusAtPointer(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!media.width || !media.height) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    const scale = Math.max(bounds.width / media.width, bounds.height / media.height);
    const imageWidth = media.width * scale;
    const imageHeight = media.height * scale;
    const currentOffsetX = (bounds.width - imageWidth) * (x / 100);
    const currentOffsetY = (bounds.height - imageHeight) * (y / 100);
    const imagePointX = event.clientX - bounds.left - currentOffsetX;
    const imagePointY = event.clientY - bounds.top - currentOffsetY;
    const horizontalRange = bounds.width - imageWidth;
    const verticalRange = bounds.height - imageHeight;
    const nextX = horizontalRange === 0
      ? x
      : ((bounds.width / 2 - imagePointX) / horizontalRange) * 100;
    const nextY = verticalRange === 0
      ? y
      : ((bounds.height / 2 - imagePointY) / verticalRange) * 100;

    onChange(
      Math.min(100, Math.max(0, nextX)),
      Math.min(100, Math.max(0, nextY)),
    );
  }

  function nudgeFocalPoint(event: ReactKeyboardEvent<HTMLButtonElement>) {
    const step = event.shiftKey ? 5 : 1;
    let nextX = x;
    let nextY = y;

    if (event.key === "ArrowLeft") nextX -= step;
    else if (event.key === "ArrowRight") nextX += step;
    else if (event.key === "ArrowUp") nextY -= step;
    else if (event.key === "ArrowDown") nextY += step;
    else return;

    event.preventDefault();
    onChange(Math.min(100, Math.max(0, nextX)), Math.min(100, Math.max(0, nextY)));
  }

  function closeDialog() {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    else setIsOpen(false);
  }

  return (
    <div className={s.root}>
      <button
        className={s.launcher}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={dialogId}
        onClick={() => setIsOpen(true)}
      >
        <span className={s.launchIcon} aria-hidden="true"><Crosshair size={16} /></span>
        <span className={s.launchCopy}>
          <strong>Set focal point</strong>
          <span>{Math.round(x)}% from left · {Math.round(y)}% from top</span>
        </span>
        <span className={s.launchAction}>Adjust</span>
      </button>

      <dialog
        ref={dialogRef}
        id={dialogId}
        className={s.dialog}
        aria-labelledby={titleId}
        aria-describedby={helpId}
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDialog();
        }}
      >
        <header className={s.dialogHeader}>
          <div className={s.dialogHeading}>
            <h2 id={titleId}>{isCategory ? "Set category image focal point" : "Set image focal point"}</h2>
            <p id={helpId}>
              {isCategory
                ? "Klik subjek utama pada pratinjau kartu untuk memusatkannya. Posisi ini dipakai pada kartu kategori homepage desktop dan mobile."
                : "Klik subjek utama pada pratinjau lebar untuk memusatkannya. Gunakan tombol panah atau penggeser untuk penyesuaian halus."}
            </p>
          </div>
          <button className={s.closeButton} type="button" aria-label="Close focal point settings" onClick={closeDialog}>
            <X size={18} />
          </button>
        </header>

        <div className={s.dialogBody}>
          <div className={`${s.previewGrid} ${isCategory ? s.categoryPreviewGrid : ""}`}>
            <figure className={`${s.figure} ${s.primaryFigure}`}>
              <div className={s.previewLabel}>
                <strong>{isCategory ? "Desktop category card" : "Desktop article"}</strong>
                <span>Interactive preview · 2:1</span>
              </div>
              <button
                className={`${s.frame} ${isCategory ? s.categoryDesktopFrame : s.detailFrame}`}
                type="button"
                aria-label={`${isCategory ? "Select the category image subject" : "Select the focal point subject"}. Horizontal position ${Math.round(x)} percent, vertical position ${Math.round(y)} percent. Use arrow keys to adjust.`}
                aria-describedby={helpId}
                onPointerDown={focusAtPointer}
                onKeyDown={nudgeFocalPoint}
              >
                <img src={src} alt="" draggable={false} style={{ objectPosition: position }} />
                <span className={s.centerMark} aria-hidden="true" />
              </button>
            </figure>

            <figure className={s.figure}>
              <div className={s.previewLabel}>
                <strong>{isCategory ? "Mobile category card" : "Article card"}</strong>
                <span>16:10</span>
              </div>
              <div className={`${s.frame} ${isCategory ? s.categoryMobileFrame : s.cardFrame}`}>
                <img src={src} alt="" draggable={false} style={{ objectPosition: position }} />
                <span className={s.centerMark} aria-hidden="true" />
              </div>
            </figure>

            <figure className={s.figure}>
              <div className={s.previewLabel}>
                <strong>{isCategory ? "Category card" : "Mobile article"}</strong>
                <span>4:3</span>
              </div>
              <div className={`${s.frame} ${s.mobileFrame}`}>
                <img src={src} alt="" draggable={false} style={{ objectPosition: position }} />
                <span className={s.centerMark} aria-hidden="true" />
              </div>
            </figure>
          </div>

          <div className={s.controls}>
            <label className={s.control} htmlFor={xInputId}>
              <span className={s.controlHead}>
                <span>Horizontal</span>
                <output htmlFor={xInputId}>{x.toFixed(1)}%</output>
              </span>
              <input
                id={xInputId}
                type="range"
                min={0}
                max={100}
                step={0.1}
                value={x}
                aria-label="Horizontal focal point position"
                aria-valuetext={`${x.toFixed(1)}% from left`}
                onChange={(event) => onChange(Number(event.currentTarget.value), y)}
              />
            </label>

            <label className={s.control} htmlFor={yInputId}>
              <span className={s.controlHead}>
                <span>Vertikal</span>
                <output htmlFor={yInputId}>{y.toFixed(1)}%</output>
              </span>
              <input
                id={yInputId}
                type="range"
                min={0}
                max={100}
                step={0.1}
                value={y}
                aria-label="Vertical focal point position"
                aria-valuetext={`${y.toFixed(1)}% from top`}
                onChange={(event) => onChange(x, Number(event.currentTarget.value))}
              />
            </label>
          </div>
        </div>

        <footer className={s.dialogFooter}>
          <button className={s.reset} type="button" onClick={() => onChange(50, 50)} disabled={x === 50 && y === 50}>
            <RotateCcw size={14} />
            Reset to center
          </button>
          <button className={s.done} type="button" onClick={closeDialog}>Done</button>
        </footer>
      </dialog>
    </div>
  );
}

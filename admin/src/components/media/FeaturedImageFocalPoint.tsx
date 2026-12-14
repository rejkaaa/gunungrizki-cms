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

type Frame = { key: string; label: string; ratio: number; ratioLabel: string };

/** Ukuran potongan sama dengan yang dipakai situs publik. */
const FRAMES: Record<"article" | "category", Frame[]> = {
  article: [
    { key: "page", label: "Article page", ratio: 2, ratioLabel: "2:1" },
    { key: "card", label: "Article card", ratio: 1.6, ratioLabel: "16:10" },
    { key: "mobile", label: "Mobile", ratio: 4 / 3, ratioLabel: "4:3" },
  ],
  category: [
    { key: "desktop", label: "Desktop card", ratio: 2, ratioLabel: "2:1" },
    { key: "mobile", label: "Mobile card", ratio: 1.6, ratioLabel: "16:10" },
  ],
};

const clamp = (value: number) => Math.min(100, Math.max(0, value));

/**
 * Bagian gambar yang tampak pada bingkai berrasio `ratio`, sebagai pecahan gambar utuh.
 * Sama dengan perilaku object-position di situs.
 */
function visibleRect(ratio: number, imageRatio: number, x: number, y: number) {
  if (ratio > imageRatio) {
    const h = imageRatio / ratio;
    return { left: 0, top: ((1 - h) * y) / 100, width: 1, height: h };
  }
  const w = ratio / imageRatio;
  return { left: ((1 - w) * x) / 100, top: 0, width: w, height: 1 };
}

export function FeaturedImageFocalPoint({ media, focalX, focalY, onChange, mode = "article" }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();
  const titleId = useId();
  const helpId = useId();
  const frames = FRAMES[mode];
  const [activeKey, setActiveKey] = useState(frames[0].key);
  const x = Number.isFinite(focalX) ? clamp(focalX) : 50;
  const y = Number.isFinite(focalY) ? clamp(focalY) : 50;
  const position = `${x}% ${y}%`;
  const src = mediaUrl(media, "large");
  const isCategory = mode === "category";
  const imageRatio = media.width && media.height ? media.width / media.height : 1.5;
  const active = frames.find((frame) => frame.key === activeKey) ?? frames[0];
  const crop = visibleRect(active.ratio, imageRatio, x, y);
  const moved = Math.round(x) !== 50 || Math.round(y) !== 50;
  const launcherFrame = frames.find((frame) => frame.key === "card" || frame.key === "mobile") ?? frames[0];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  function placeAtPointer(event: ReactPointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    onChange(
      clamp(((event.clientX - bounds.left) / bounds.width) * 100),
      clamp(((event.clientY - bounds.top) / bounds.height) * 100),
    );
  }

  function startDrag(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    placeAtPointer(event);
  }

  function dragMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) placeAtPointer(event);
  }

  function nudge(event: ReactKeyboardEvent<HTMLButtonElement>) {
    const step = event.shiftKey ? 5 : 1;
    let nextX = x;
    let nextY = y;
    if (event.key === "ArrowLeft") nextX -= step;
    else if (event.key === "ArrowRight") nextX += step;
    else if (event.key === "ArrowUp") nextY -= step;
    else if (event.key === "ArrowDown") nextY += step;
    else return;
    event.preventDefault();
    onChange(clamp(nextX), clamp(nextY));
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
        <span className={s.launchThumb} style={{ aspectRatio: launcherFrame.ratio }}>
          <img src={src} alt="" draggable={false} style={{ objectPosition: position }} />
        </span>
        <span className={s.launchCopy}>
          <strong>Set focal point</strong>
          <span>{moved ? "Custom position" : "Centered"}</span>
        </span>
        <span className={s.launchAction}>
          <Crosshair size={14} aria-hidden="true" /> Adjust
        </span>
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
            <h2 id={titleId}>{isCategory ? "Category image focal point" : "Image focal point"}</h2>
            <p id={helpId}>
              Seret titik ke bagian gambar yang harus selalu terlihat. Hasil potongan di setiap ukuran tampil
              langsung di samping.
            </p>
          </div>
          <button className={s.closeButton} type="button" aria-label="Close focal point settings" onClick={closeDialog}>
            <X size={18} />
          </button>
        </header>

        <div className={s.dialogBody}>
          <div className={s.editor}>
            <div className={s.stageColumn}>
              <div className={s.tabs} role="group" aria-label="Crop overlay">
                {frames.map((frame) => (
                  <button
                    key={frame.key}
                    type="button"
                    aria-pressed={frame.key === active.key}
                    onClick={() => setActiveKey(frame.key)}
                  >
                    {frame.label}
                  </button>
                ))}
              </div>
              <div
                className={s.stage}
                style={{ aspectRatio: imageRatio, width: `min(100%, calc(46dvh * ${imageRatio}))` }}
                onPointerDown={startDrag}
                onPointerMove={dragMove}
              >
                <img src={src} alt="" draggable={false} />
                <span
                  className={s.crop}
                  style={{
                    left: `${crop.left * 100}%`,
                    top: `${crop.top * 100}%`,
                    width: `${crop.width * 100}%`,
                    height: `${crop.height * 100}%`,
                  }}
                  aria-hidden="true"
                />
                <button
                  type="button"
                  className={s.dot}
                  style={{ left: `${x}%`, top: `${y}%` }}
                  aria-label={isCategory ? "Category image focal point" : "Image focal point"}
                  aria-describedby={helpId}
                  onKeyDown={nudge}
                />
              </div>
              <div className={s.presets} role="group" aria-label="Quick positions">
                <button type="button" aria-pressed={Math.round(y) === 0} onClick={() => onChange(x, 0)}>
                  Top
                </button>
                <button
                  type="button"
                  aria-pressed={Math.round(x) === 50 && Math.round(y) === 50}
                  onClick={() => onChange(50, 50)}
                >
                  Center
                </button>
                <button type="button" aria-pressed={Math.round(y) === 100} onClick={() => onChange(x, 100)}>
                  Bottom
                </button>
              </div>
              <p className={s.keys}>
                Keyboard: tombol panah untuk menggeser sedikit, tambah <kbd>Shift</kbd> untuk lebih jauh.
              </p>
            </div>

            <div className={s.previewColumn}>
              <div className={s.previews}>
                {frames.map((frame) => (
                  <figure key={frame.key} className={s.figure}>
                    <button
                      type="button"
                      className={`${s.frame} ${frame.key === active.key ? s.frameOn : ""}`}
                      style={{ aspectRatio: frame.ratio }}
                      aria-label={`Show ${frame.label} crop on the image`}
                      aria-pressed={frame.key === active.key}
                      onClick={() => setActiveKey(frame.key)}
                    >
                      <img src={src} alt="" draggable={false} style={{ objectPosition: position }} />
                    </button>
                    <figcaption>
                      <strong>{frame.label}</strong>
                      <span>{frame.ratioLabel}</span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </div>
        </div>

        <footer className={s.dialogFooter}>
          {moved ? (
            <button className={s.reset} type="button" onClick={() => onChange(50, 50)}>
              <RotateCcw size={14} />
              Reset to center
            </button>
          ) : (
            <span />
          )}
          <button className={s.done} type="button" onClick={closeDialog}>
            Done
          </button>
        </footer>
      </dialog>
    </div>
  );
}

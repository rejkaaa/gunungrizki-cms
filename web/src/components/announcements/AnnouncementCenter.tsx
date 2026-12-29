"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import s from "./AnnouncementCenter.module.css";

export type AnnouncementView = {
  id: string;
  title: string;
  summary: string;
  body: string | null;
  level: "CRITICAL" | "IMPORTANT" | "INFO";
  popup: boolean;
  /** Pop-up hanya menampilkan gambar; teks tetap ada di daftar pengumuman. */
  imageOnly: boolean;
  href: string | null;
  linkText: string;
  image: {
    src: string;
    thumb: string;
    width: number;
    height: number;
    alt: string;
  } | null;
};

type Seen = Record<string, true>;

const KEY = "gr-pengumuman-v1";
const LABEL: Record<AnnouncementView["level"], string> = {
  CRITICAL: "Kritis",
  IMPORTANT: "Penting",
  INFO: "Info",
};

function readStore(): { seen: Seen; popup: Seen } {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return { seen: raw.seen ?? {}, popup: raw.popup ?? {} };
  } catch {
    return { seen: {}, popup: {} };
  }
}

function writeStore(seen: Seen, popup: Seen, ids: string[]) {
  const keep = (map: Seen) =>
    Object.fromEntries(Object.keys(map).filter((id) => ids.includes(id)).map((id) => [id, true]));
  try {
    localStorage.setItem(KEY, JSON.stringify({ seen: keep(seen), popup: keep(popup) }));
  } catch {
    /* penyimpanan diblokir: pengumuman tetap tampil, hanya tidak diingat */
  }
}

function Paragraphs({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\n\s*\n/)
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part, i) => (
          <p key={i}>{part}</p>
        ))}
    </>
  );
}

/** Pop-up sekali per pengunjung untuk pengumuman penting, plus ikon lonceng berisi semua pengumuman aktif. */
/** Gambar yang lebih lebar daripada tingginya ditampilkan lebih besar di layar lebar. */
const lanskap = (img: { width: number; height: number } | null) => !!img && img.width / img.height >= 1.2;

export default function AnnouncementCenter({ items }: { items: AnnouncementView[] }) {
  const pathname = usePathname();
  const hidden = pathname.startsWith("/pratinjau");
  const ids = items.map((item) => item.id);

  const [ready, setReady] = useState(false);
  const [seen, setSeen] = useState<Seen>({});
  const [popupDone, setPopupDone] = useState<Seen>({});
  const [panelOpen, setPanelOpen] = useState(false);
  const [dialog, setDialog] = useState<{ item: AnnouncementView; manual: boolean } | null>(null);

  const bellRef = useRef<HTMLButtonElement>(null);
  const xRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  // Baca ingatan pengunjung setelah halaman tampil, supaya HTML server dan klien tetap sama.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const store = readStore();
      setSeen(store.seen);
      setPopupDone(store.popup);
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function persist(nextSeen: Seen, nextPopup: Seen) {
    writeStore(nextSeen, nextPopup, ids);
  }

  const pending = ready ? items.find((item) => item.popup && !popupDone[item.id]) : undefined;

  // Pop-up otomatis: satu per satu, tertunda sebentar agar halaman selesai muncul.
  useEffect(() => {
    if (hidden || dialog || !pending) return;
    const timer = window.setTimeout(() => {
      returnFocus.current = document.activeElement as HTMLElement | null;
      setDialog({ item: pending, manual: false });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [hidden, dialog, pending]);

  function closeDialog() {
    if (!dialog) return;
    if (!dialog.manual) {
      const nextSeen = { ...seen, [dialog.item.id]: true as const };
      const nextPopup = { ...popupDone, [dialog.item.id]: true as const };
      setSeen(nextSeen);
      setPopupDone(nextPopup);
      persist(nextSeen, nextPopup);
    }
    setDialog(null);
    window.setTimeout(() => returnFocus.current?.focus?.(), 0);
  }

  // Efek papan ketik memakai versi terbaru tanpa dijalankan ulang tiap render.
  const closeRef = useRef(closeDialog);
  useEffect(() => {
    closeRef.current = closeDialog;
  });

  // Fokus masuk ke dialog, Esc menutup, Tab berputar di dalamnya, halaman di belakang tidak bergulir.
  useEffect(() => {
    if (!dialog) return;
    xRef.current?.focus();
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled])");
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      html.style.overflow = before;
    };
  }, [dialog]);

  // Panel lonceng: Esc menutup, klik di luar menutup.
  useEffect(() => {
    if (!panelOpen || dialog) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPanelOpen(false);
        bellRef.current?.focus();
      }
    };
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || bellRef.current?.contains(target)) return;
      setPanelOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [panelOpen, dialog]);

  function togglePanel() {
    if (panelOpen) {
      setPanelOpen(false);
      return;
    }
    const nextSeen: Seen = { ...seen };
    ids.forEach((id) => (nextSeen[id] = true));
    setSeen(nextSeen);
    persist(nextSeen, popupDone);
    setPanelOpen(true);
  }

  function viewItem(item: AnnouncementView) {
    // Tombol di panel hilang saat panel menutup, jadi fokus kembali ke lonceng.
    returnFocus.current = bellRef.current;
    setPanelOpen(false);
    setDialog({ item, manual: true });
  }

  if (hidden || !ready) return null;

  const unread = items.filter((item) => !seen[item.id]);
  const topUnread = unread[0];
  const critical = dialog?.item.level === "CRITICAL";
  const soloGambar = !!dialog && dialog.item.imageOnly && !!dialog.item.image && !critical;

  return (
    <div className={s.root}>
      <button
        ref={bellRef}
        type="button"
        className={s.bell}
        aria-label={unread.length ? `Pengumuman, ${unread.length} belum dibaca` : "Pengumuman"}
        aria-expanded={panelOpen}
        aria-controls="gr-pengumuman-panel"
        onClick={togglePanel}
      >
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" />
        </svg>
        {unread.length > 0 && (
          <span className={`${s.badge} ${topUnread?.level === "CRITICAL" ? s.badgeCritical : ""}`} aria-hidden="true">
            {unread.length}
          </span>
        )}
      </button>

      {panelOpen && (
        <section ref={panelRef} id="gr-pengumuman-panel" className={s.panel} aria-label="Daftar pengumuman" data-lenis-prevent>
          <header className={s.panelHead}>
            <b>Pengumuman</b>
            <button type="button" className={s.x} aria-label="Tutup daftar pengumuman" onClick={() => { setPanelOpen(false); bellRef.current?.focus(); }}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="m2 2 10 10M12 2 2 12" />
              </svg>
            </button>
          </header>
          {items.map((item) => (
            <article key={item.id} className={`${s.item} ${item.image ? s.itemImg : ""} ${lanskap(item.image) ? s.itemWide : ""}`}>
              {item.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  className={s.thumb}
                  src={item.image.thumb}
                  alt=""
                  width={lanskap(item.image) ? 112 : 56}
                  height={lanskap(item.image) ? 63 : 70}
                  loading="lazy"
                />
              )}
              <div>
                <span className={`${s.tag} ${s[`tag${item.level}`]}`}>{LABEL[item.level]}</span>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
                <div className={s.links}>
                  {(item.image || item.body) && (
                    <button type="button" className={s.link} onClick={() => viewItem(item)}>
                      {item.image ? "Lihat gambar" : "Baca detail"}
                    </button>
                  )}
                  {item.href && (
                    <a className={s.link} href={item.href} {...(item.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                      {item.linkText}
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {dialog && (
        <div
          className={s.overlay}
          data-lenis-prevent
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeDialog();
          }}
        >
          <div
            ref={dialogRef}
            className={`${s.dialog} ${lanskap(dialog.item.image) ? s.dialogWide : ""} ${soloGambar ? s.dialogOnly : ""}`}
            style={dialog.item.image ? ({ "--ar": dialog.item.image.width / dialog.item.image.height } as CSSProperties) : undefined}
            role={critical ? "alertdialog" : "dialog"}
            aria-modal="true"
            {...(soloGambar
              ? { "aria-label": `${dialog.item.title}. ${dialog.item.image?.alt ?? ""}`.trim() }
              : { "aria-labelledby": "gr-pengumuman-judul", "aria-describedby": "gr-pengumuman-isi" })}
          >
            <button ref={xRef} type="button" className={`${s.x} ${s.close}`} aria-label="Tutup pengumuman" onClick={() => closeDialog()}>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="m2 2 10 10M12 2 2 12" />
              </svg>
            </button>
            {critical && <div className={s.alertHead}>Pengumuman penting</div>}
            {dialog.item.image && (
              <figure className={s.figure}>
                {(() => {
                  const gambar = (
                    <Image
                      src={dialog.item.image.src}
                      alt={dialog.item.image.alt}
                      width={dialog.item.image.width}
                      height={dialog.item.image.height}
                      sizes={lanskap(dialog.item.image) ? "(max-width: 900px) 100vw, 960px" : "(max-width: 520px) 100vw, 496px"}
                      className={s.img}
                    />
                  );
                  return soloGambar && dialog.item.href ? (
                    <a
                      className={s.imgLink}
                      href={dialog.item.href}
                      aria-label={`${dialog.item.linkText}: ${dialog.item.title}`}
                      {...(dialog.item.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    >
                      {gambar}
                    </a>
                  ) : (
                    gambar
                  );
                })()}
              </figure>
            )}
            {!soloGambar && (
            <div className={s.body}>
              <h2 id="gr-pengumuman-judul">{dialog.item.title}</h2>
              <div id="gr-pengumuman-isi" className={s.text}>
                {dialog.item.body ? <Paragraphs text={dialog.item.body} /> : <p>{dialog.item.summary}</p>}
              </div>
              {dialog.item.href && (
                <div className={s.actions}>
                  <a
                    className={`${s.btn} ${s.primary}`}
                    href={dialog.item.href}
                    {...(dialog.item.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  >
                    {dialog.item.linkText}
                  </a>
                </div>
              )}
            </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

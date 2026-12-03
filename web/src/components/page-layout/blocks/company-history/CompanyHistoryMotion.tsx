"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./CompanyHistory.module.css";

/**
 * Efek gulir untuk blok Sejarah. Markup konten datang dari server (children);
 * komponen ini hanya menambah:
 *  - paralaks tahun besar dan foto (dimatikan oleh prefers-reduced-motion),
 *  - garis progres,
 *  - indeks tahun (desktop lebar) yang menandai tonggak di tengah layar.
 * Tanpa JavaScript konten tetap utuh dan terbaca.
 */
export function CompanyHistoryMotion({ years, signature, children }: { years: string[]; signature: string; children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [current, setCurrent] = useState<string | null>(null);
  const [navOn, setNavOn] = useState(false);

  useEffect(() => {
    setMounted(true);
    const root = rootRef.current;
    if (!root) return;
    const items = [...root.querySelectorAll<HTMLElement>("[data-ch-item]")];
    const list = root.querySelector<HTMLElement>("[data-ch-list]");
    if (!items.length || !list) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;

    const update = () => {
      raf = 0;
      const H = window.innerHeight;
      const mid = H / 2;
      const factor = window.innerWidth < 900 ? 0.5 : 1;
      let best = 0;
      let bestDistance = Infinity;
      items.forEach((el, i) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < -300 || r.top > H + 300) return;
        const center = r.top + r.height / 2;
        if (reduce.matches) {
          el.style.removeProperty("--yy");
          el.style.removeProperty("--sy");
        } else {
          const p = (center - mid) / H;
          el.style.setProperty("--yy", `${(p * H * 0.38 * factor).toFixed(1)}px`);
          el.style.setProperty("--sy", `${(p * H * -0.14 * factor).toFixed(1)}px`);
        }
        const d = Math.abs(center - mid);
        if (d < bestDistance) {
          bestDistance = d;
          best = i;
        }
      });
      const lr = list.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (H * 0.5 - lr.top) / Math.max(1, lr.height)));
      barRef.current?.style.setProperty("--p", progress.toFixed(4));
      setNavOn(lr.top < H * 0.55 && lr.bottom > H * 0.62);
      setCurrent(items[best].dataset.year || null);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reduce.addEventListener("change", schedule);
    schedule();
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reduce.removeEventListener("change", schedule);
    };
  // `signature` berubah saat entri ditambah/dihapus/diurutkan ulang: daftar elemen dibaca ulang.
  }, [signature]);

  const jump = (year: string) => {
    const target = [...(rootRef.current?.querySelectorAll<HTMLElement>("[data-ch-item]") ?? [])].find(
      (el) => el.dataset.year === year,
    );
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
  };

  return (
    <div className={styles.stage} ref={rootRef}>
      <div className={styles.bar} aria-hidden="true">
        <i ref={barRef} />
      </div>
      {children}
      {mounted && years.length > 1 && (
        <nav className={`${styles.index} ${navOn ? "" : styles.indexOff}`} aria-label="Loncat ke tahun">
          {years.map((year) => (
            <button
              key={year}
              type="button"
              className={styles.indexButton}
              aria-current={current === year ? "true" : undefined}
              onClick={() => jump(year)}
            >
              <span>{year}</span>
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}

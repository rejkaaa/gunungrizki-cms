"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import s from "./Laporan.module.css";

type Props = { id: string; year: number; count: number; children: ReactNode };

/** Satu rak per tahun: judul, jumlah, dan baris kartu yang bisa digeser. */
export default function ShelfSection({ id, year, count, children }: Props) {
  const rowRef = useRef<HTMLUListElement>(null);
  const [overflow, setOverflow] = useState(false);

  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    const check = () => setOverflow(el.scrollWidth > el.clientWidth + 4);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [count]);

  const by = (d: number) => {
    const el = rowRef.current;
    if (el) el.scrollBy({ left: d * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <section className={s.sh} id={id} aria-label={`Laporan ${year}`}>
      <div className={s.shh}>
        <h2 className={s.shy}>{year}</h2>
        <span className={s.shc}>{count} dokumen</span>
        {overflow ? (
          <span className={s.nvs}>
            <button type="button" className={s.nv} aria-label="Geser ke kiri" onClick={() => by(-1)}>
              <ChevronLeft size={20} aria-hidden="true" />
            </button>
            <button type="button" className={s.nv} aria-label="Geser ke kanan" onClick={() => by(1)}>
              <ChevronRight size={20} aria-hidden="true" />
            </button>
          </span>
        ) : null}
      </div>
      <ul ref={rowRef} className={s.row} tabIndex={0} aria-label={`Dokumen ${year}`} data-lenis-prevent>
        {children}
      </ul>
    </section>
  );
}

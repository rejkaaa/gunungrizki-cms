"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { scrollToSection } from "@/lib/smooth-scroll";
import s from "./Laporan.module.css";

export type YearItem = { id: string; label: string; count?: number };

/** Penggeser tahun yang menempel di bawah header; menandai tahun yang sedang dilihat. */
export default function YearNav({ years }: { years: YearItem[] }) {
  const navRef = useRef<HTMLElement>(null);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [box, setBox] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const [ready, setReady] = useState(false);

  const measure = useCallback(() => {
    const b = btns.current[active];
    if (b) setBox({ x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight });
  }, [active]);

  useEffect(() => {
    measure();
    const b = btns.current[active];
    if (b) navRef.current?.scrollTo({ left: Math.max(0, b.offsetLeft - 24), behavior: "smooth" });
    const raf = requestAnimationFrame(() => setReady(true));
    const ro = new ResizeObserver(measure);
    if (navRef.current) ro.observe(navRef.current);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [active, measure]);

  useEffect(() => {
    let raf = 0;
    const spy = () => {
      let c = 0;
      years.forEach((y, i) => {
        const el = document.getElementById(y.id);
        if (el && el.getBoundingClientRect().top <= 170) c = i;
      });
      setActive(c);
    };
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(spy);
    };
    spy();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [years]);

  return (
    <nav ref={navRef} className={s.sc} aria-label="Lompat ke tahun" data-lenis-prevent>
      <span
        className={`${s.scind} ${ready ? "" : s.still}`}
        style={{ width: box.w, height: box.h, transform: `translate(${box.x}px, ${box.y}px)` }}
        aria-hidden="true"
      />
      <span className={s.sci}>
        {years.map((y, i) => (
          <button
            key={y.id}
            ref={(el) => {
              btns.current[i] = el;
            }}
            type="button"
            className={s.scb}
            aria-current={i === active}
            onClick={() => {
              const target = document.getElementById(y.id);
              if (target) scrollToSection(target);
            }}
          >
            {y.label}
            {y.count !== undefined ? <i>{y.count}</i> : null}
          </button>
        ))}
      </span>
    </nav>
  );
}

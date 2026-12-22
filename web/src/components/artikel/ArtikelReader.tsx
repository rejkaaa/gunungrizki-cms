"use client";

import { useEffect, useRef, useState } from "react";
import type { Heading } from "@/lib/artikel-toc";
import { scrollToSection } from "@/lib/smooth-scroll";
import s from "./ArtikelDetail.module.css";

/** Batang progres baca di tepi atas layar, dihitung dari elemen isi artikel. */
export function ReadProgress({ targetId }: { targetId: string }) {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      const el = document.getElementById(targetId);
      if (!el || !bar.current) return;
      const r = el.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight * 0.5)));
      bar.current.style.transform = `scaleX(${t})`;
    };
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [targetId]);
  return <div ref={bar} className={s.progress} aria-hidden="true" />;
}

/** Daftar isi dari judul bagian; menandai bagian yang sedang dibaca. */
export function TocNav({ headings }: { headings: Heading[] }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    let raf = 0;
    const spy = () => {
      let c = 0;
      headings.forEach((h, i) => {
        const el = document.getElementById(h.id);
        if (el && el.getBoundingClientRect().top <= 160) c = i;
      });
      setActive(c);
    };
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(spy);
    };
    spy();
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
    };
  }, [headings]);

  if (headings.length === 0) return null;
  return (
    <nav className={s.toc} aria-label="Daftar isi">
      <p>Daftar isi</p>
      {headings.map((h, i) => (
        <a
          key={h.id}
          href={`#${h.id}`}
          className={i === active ? s.on : undefined}
          aria-current={i === active ? "location" : undefined}
          onClick={(e) => {
            e.preventDefault();
            const target = document.getElementById(h.id);
            if (target) scrollToSection(target);
          }}
        >
          {h.text}
        </a>
      ))}
    </nav>
  );
}

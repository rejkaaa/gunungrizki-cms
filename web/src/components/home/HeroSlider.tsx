"use client";

import Image from "next/image";
import {
  useCallback, useEffect, useRef, useState,
  type CSSProperties, type TouchEvent,
} from "react";
import ContourArt from "@/components/illustrations/ContourArt";
import type { HeroSlide } from "@/lib/home-data";
import s from "./HeroSlider.module.css";

const DURATION = 4000; // ms per banner

export default function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const len = slides.length;
  const heroRef = useRef<HTMLElement>(null);
  const indexRef = useRef(0);
  const startRef = useRef(0);
  const touchRef = useRef({ x: 0, y: 0 });
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState<number | null>(null);

  const go = useCallback(
    (n: number) => {
      const next = (n + len) % len;
      const from = indexRef.current;
      if (next !== from) {
        setLeaving(from);
        window.setTimeout(() => setLeaving((v) => (v === from ? null : v)), 1400);
      }
      indexRef.current = next;
      setIndex(next);
      startRef.current = performance.now();
      heroRef.current?.style.setProperty("--pr", "0");
    },
    [len],
  );

  // Autoplay + progres titik indikator (tanpa re-render per frame).
  useEffect(() => {
    if (len < 2) return;
    startRef.current = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.max(0, (now - startRef.current) / DURATION);
      if (p >= 1) go(indexRef.current + 1);
      else heroRef.current?.style.setProperty("--pr", p.toFixed(4));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const reset = () => {
      startRef.current = performance.now();
    };
    document.addEventListener("visibilitychange", reset);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", reset);
    };
  }, [len, go]);

  // Hero diam; hanya lapisan gelap tipis yang menebal saat seksi di bawahnya naik.
  useEffect(() => {
    let raf = 0;
    const update = () =>
      heroRef.current?.style.setProperty(
        "--sh",
        Math.min(1, window.scrollY / window.innerHeight).toFixed(3),
      );
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: TouchEvent) => {
    const t = e.changedTouches[0];
    const dx = t.clientX - touchRef.current.x;
    const dy = t.clientY - touchRef.current.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) go(indexRef.current + (dx < 0 ? 1 : -1));
  };

  return (
    <section
      ref={heroRef}
      className={s.hero}
      aria-roledescription="carousel"
      aria-label="Sorotan layanan"
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {slides.map((sl, k) => (
        <article
          key={sl.id}
          className={[s.sl, k === index ? s.on : "", k === leaving ? s.pv : ""].join(" ")}
          role="group"
          aria-roledescription="slide"
          aria-label={`${k + 1} dari ${len}`}
          aria-hidden={k !== index}
          style={
            {
              "--rz-bg1": sl.palette.bg,
              "--rz-ln": sl.palette.line,
              "--rz-hl": sl.palette.hl,
            } as CSSProperties
          }
        >
          {sl.image ? (
            <>
              {sl.mobileImage ? (
                <>
                  <Image
                    src={sl.image}
                    alt=""
                    fill
                    sizes="(max-width: 768px) 0px, 100vw"
                    preload={k === 0}
                    className={`${s.photo} ${s.photoDesktop}`}
                  />
                  <Image
                    src={sl.mobileImage}
                    alt=""
                    fill
                    sizes="(max-width: 768px) 100vw, 0px"
                    preload={k === 0}
                    className={`${s.photo} ${s.photoMobile}`}
                  />
                </>
              ) : (
                <Image
                  src={sl.image}
                  alt=""
                  fill
                  sizes="100vw"
                  preload={k === 0}
                  className={s.photo}
                />
              )}
              {sl.name ? <span className={s.shade} /> : null}
            </>
          ) : (
            <ContourArt
              className={s.art}
              viewBox="0 0 1600 900"
              align="xMaxYMid slice"
              cx={1300} cy={430} count={28} step={34} r0={40}
              phase={sl.phase} sx={1.25} highlight={[9, 17]}
            />
          )}
          {sl.name ? (
            <div className={s.tx}>
              <h2>{sl.name}</h2>
              {sl.tagline ? <p className={s.tg}>{sl.tagline}</p> : null}
              {sl.text ? <p className={s.ds}>{sl.text}</p> : null}
            </div>
          ) : null}
        </article>
      ))}

      {len > 1 ? (
        <div className={s.dt} role="group" aria-label="Pilih banner">
          {slides.map((sl, k) => (
            <button
              key={sl.id}
              type="button"
              className={s.dot}
              aria-label={sl.name ? `Banner ${k + 1}: ${sl.name}` : `Banner ${k + 1}`}
              aria-current={k === index}
              onClick={() => go(k)}
            >
              <i />
            </button>
          ))}
        </div>
      ) : null}
      <div className={s.scrim} aria-hidden="true" />
    </section>
  );
}

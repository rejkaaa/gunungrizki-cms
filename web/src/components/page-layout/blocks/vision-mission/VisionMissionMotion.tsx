"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { getSmoothScroll } from "../../../../lib/smooth-scroll";
import styles from "./VisionMission.module.css";

/**
 * Efek gulir blok Visi dan Misi. Markup datang dari server (children); komponen ini:
 *  - mengisi warna tiap kata visi huruf demi huruf mengikuti gulir (dihaluskan),
 *  - menggambar garis bawah kata kunci, mengisi garis progres, dan menghitung kata,
 *  - menahan kalimat utuh sejenak (jeda) sebelum lanjut ke misi,
 *  - mengganti misi satu per satu dan menghitung naik angkanya.
 * Dimatikan (konten tetap utuh dan bertumpuk) bila prefers-reduced-motion, layar sangat pendek,
 * atau JavaScript gagal. Atribut `data-motion="on"` pada root menyalakan gaya efeknya.
 */

const FINISH = 0.74; /* visi selesai di 74% gulir; sisanya jeda agar kalimat utuh terbaca */

export function VisionMissionMotion({ signature, children }: { signature: string; children: ReactNode }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const root = host?.querySelector<HTMLElement>("[data-vm-root]");
    if (!host || !root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const short = window.matchMedia("(max-height: 520px)");
    if (reduce.matches || short.matches) return;

    const vision = root.querySelector<HTMLElement>("[data-vm-vision]");
    const missions = root.querySelector<HTMLElement>("[data-vm-missions]");
    const words = [...root.querySelectorAll<HTMLElement>("[data-vm-word]")];
    const items = [...root.querySelectorAll<HTMLElement>("[data-vm-item]")];
    const rails = [...root.querySelectorAll<HTMLElement>("[data-vm-rail]")];
    const bar = root.querySelector<HTMLElement>("[data-vm-bar]");
    const count = root.querySelector<HTMLElement>("[data-vm-count]");
    const hint = root.querySelector<HTMLElement>("[data-vm-hint]");
    const done = root.querySelector<HTMLElement>("[data-vm-done]");
    const figs = items.map((el) => el.querySelector<HTMLElement>("[data-vm-fig]"));

    root.dataset.motion = "on";
    let target = 0;
    let current = 0;
    let shown = -1;
    let raf = 0;
    const timers = new Set<number>();

    const offset = () => {
      const sk = (vision ?? missions)?.querySelector<HTMLElement>(`.${styles.sk}`);
      return sk ? parseFloat(getComputedStyle(sk).top) || 0 : 0;
    };
    const progress = (el: HTMLElement) => {
      const off = offset();
      const r = el.getBoundingClientRect();
      const span = Math.max(1, r.height - (window.innerHeight - off));
      return Math.min(1, Math.max(0, (off - r.top) / span));
    };

    const countUp = (el: HTMLElement | null) => {
      if (!el || el.dataset.n === undefined || el.dataset.n === "") return;
      const n = Number(el.dataset.n);
      const pre = el.dataset.pre ?? "";
      const suf = el.dataset.suf ?? "";
      const t0 = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - t0) / 900);
        el.textContent = `${pre}${Math.round(n * (1 - Math.pow(1 - k, 3)))}${suf}`;
        if (k < 1) timers.add(requestAnimationFrame(step));
      };
      timers.add(requestAnimationFrame(step));
    };

    const setItem = (i: number) => {
      if (i === shown) return;
      const first = shown < 0;
      shown = i;
      items.forEach((el, j) => {
        el.dataset.state = j === i ? "on" : j < i ? "past" : "next";
      });
      rails.forEach((b, j) => {
        b.dataset.on = j <= i ? "true" : "false";
        b.setAttribute("aria-current", j === i ? "true" : "false");
      });
      if (!first) countUp(figs[i]);
    };

    const paintVision = () => {
      if (!vision) return;
      const n = words.length;
      const k = Math.min(1, current / FINISH);
      const lit = k * n;
      words.forEach((w, i) => {
        const v = Math.min(1, Math.max(0, lit - i));
        w.style.setProperty("--w", v.toFixed(3));
        w.style.setProperty("--u", Math.pow(Math.max(0, (v - 0.7) / 0.3), 2).toFixed(3));
      });
      bar?.style.setProperty("transform", `scaleX(${k.toFixed(3)})`);
      if (count) count.textContent = `${String(Math.min(n, Math.floor(lit + 0.001))).padStart(2, "0")}/${String(n).padStart(2, "0")}`;
      if (hint) hint.style.opacity = current > 0.03 ? "0" : "1";
      done?.setAttribute("data-on", current >= FINISH + 0.02 ? "true" : "false");
    };

    const loop = () => {
      raf = 0;
      const d = target - current;
      current = Math.abs(d) < 0.0004 ? target : current + d * 0.14;
      paintVision();
      if (current !== target) raf = requestAnimationFrame(loop);
    };

    const update = () => {
      if (vision) target = progress(vision);
      if (missions && items.length) {
        setItem(Math.min(items.length - 1, Math.floor(progress(missions) * items.length * 0.999)));
      }
      if (!raf) raf = requestAnimationFrame(loop);
    };

    const railClick = (e: Event) => {
      const b = (e.currentTarget as HTMLElement) ?? null;
      const i = Number(b?.dataset.vmRail);
      if (!missions || Number.isNaN(i)) return;
      const off = offset();
      const r = missions.getBoundingClientRect();
      const span = r.height - (window.innerHeight - off);
      const y = window.scrollY + r.top - off + span * ((i + 0.5) / items.length);
      const lenis = getSmoothScroll();
      if (lenis) lenis.scrollTo(y);
      else window.scrollTo({ top: y, behavior: "smooth" });
    };

    rails.forEach((b) => b.addEventListener("click", railClick));
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    if (items.length) setItem(0);
    update();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      timers.forEach((t) => cancelAnimationFrame(t));
      rails.forEach((b) => b.removeEventListener("click", railClick));
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      delete root.dataset.motion;
      words.forEach((w) => {
        w.style.removeProperty("--w");
        w.style.removeProperty("--u");
      });
    };
  // `signature` berubah saat isi blok diubah: elemen dibaca ulang.
  }, [signature]);

  return <div ref={hostRef}>{children}</div>;
}

import type { ReactNode } from "react";
import HeroSlider from "./HeroSlider";
import ServicePanels from "./ServicePanels";
import { SERVICE_GROUPS, type HeroSlide } from "@/lib/home-data";
import s from "./HomeLanding.module.css";

/**
 * Beranda tersusun dari hero, kategori produk, lalu section lanjutan yang dikirim sebagai children.
 */
export default function HomeLanding({ slides, children }: { slides: HeroSlide[]; children?: ReactNode }) {
  return (
    <>
      <h1 className="sr-only">BPR Gunung Rizki</h1>
      <HeroSlider slides={slides} />
      <div className={s.gap} aria-hidden="true" />
      <div className={s.sheet}>
        <section className={s.inner} aria-labelledby="layanan-judul">
          <div className={s.head}>
            <h2 id="layanan-judul">Pilih kategori produk sesuai kebutuhan Anda</h2>
            <p>Jelajahi tabungan, deposito, dan kredit. Rincian produk tersedia di halaman masing-masing.</p>
          </div>
          <div className={s.panels}>
            <ServicePanels groups={SERVICE_GROUPS} />
          </div>
        </section>
        {children}
      </div>
    </>
  );
}

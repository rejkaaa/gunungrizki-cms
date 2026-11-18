import type { ReactNode } from "react";
import HeroSlider from "./HeroSlider";
import ServicePanels from "./ServicePanels";
import type { HeroSlide, ServiceGroup } from "@/lib/home-data";
import s from "./HomeLanding.module.css";

/**
 * Beranda tersusun dari hero, kategori produk, lalu section lanjutan yang dikirim sebagai children.
 */
export default function HomeLanding({ slides, groups, children }: {
  slides: HeroSlide[];
  groups: readonly ServiceGroup[];
  children?: ReactNode;
}) {
  return (
    <>
      <h1 className="sr-only">BPR Gunung Rizki</h1>
      <HeroSlider slides={slides} />
      <div className={s.gap} aria-hidden="true" />
      <div className={s.sheet}>
        {groups.length ? (
          <section className={s.inner} aria-labelledby="layanan-judul">
            <div className={s.head}>
              <h2 id="layanan-judul">Pilih kategori produk sesuai kebutuhan Anda</h2>
              <p>Jelajahi kategori produk kami. Rincian tersedia di halaman masing-masing.</p>
            </div>
            <div className={s.panels}>
              <ServicePanels groups={groups} />
            </div>
          </section>
        ) : null}
        {children}
      </div>
    </>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import ArticleArt from "@/components/illustrations/ArticleArt";
import type { ArticleCard } from "@/lib/article-data";
import s from "./HomeArticles.module.css";

function Cover({
  a,
  index,
  sizes,
}: {
  a: ArticleCard;
  index: number;
  sizes: string;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const images = a.images;

  useEffect(() => {
    if (images.length < 2 || paused) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion) return;

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % images.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [images.length, paused]);

  useEffect(() => {
    setActiveIndex(0);
  }, [a.slug]);

  return (
    <span
      className={s.img}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-hidden="true"
    >
      {images.length > 0 ? (
        <>
          <span className={s.slides}>
            {images.map((src, slideIndex) => (
              <span
                className={`${s.slide} ${slideIndex === activeIndex ? s.slideActive : ""}`}
                key={`${a.slug}-${src}-${slideIndex}`}
              >
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes={sizes}
                  style={a.imageObjectPosition ? { objectPosition: a.imageObjectPosition } : undefined}
                />
              </span>
            ))}
          </span>
          {images.length > 1 ? (
            <span className={s.indicators}>
              {images.map((_, slideIndex) => (
                <span
                  className={`${s.indicator} ${slideIndex === activeIndex ? s.indicatorActive : ""}`}
                  key={`${a.slug}-indicator-${slideIndex}`}
                />
              ))}
            </span>
          ) : null}
        </>
      ) : (
        <ArticleArt
          index={index}
          uid={`${a.slug.replace(/[^a-z0-9]/gi, "") || "artikel"}-${index}`}
        />
      )}
    </span>
  );
}

function Meta({ a }: { a: ArticleCard }) {
  return (
    <div className={s.meta}>
      {a.category ? <b>{a.category}</b> : null}
      {a.date ? <time dateTime={a.iso}>{a.date}</time> : null}
    </div>
  );
}

/** Artikel utama (kiri) dan daftar info (kanan). Slot section tetap tampil saat CMS kosong/gagal. */
export default function HomeArticles({
  event,
  info,
  unavailable = false,
}: {
  event?: ArticleCard;
  info: ArticleCard[];
  unavailable?: boolean;
}) {
  return (
    <section className={s.sec} aria-labelledby="artikel-judul">
      <div className={s.head}>
        <h2 id="artikel-judul">Event Gunung Rizki</h2>
        <Link href="/artikel" className={s.all}>
          Lihat semua
        </Link>
      </div>
      {event ? (
        <div className={s.grid}>
          <Link
            href={`/artikel/${event.slug}`}
            className={`${s.card} ${s.feat}`}
          >
            <Cover a={event} index={0} sizes="(max-width: 860px) 100vw, 60vw" />
            <Meta a={event} />
            <h3>{event.title}</h3>
            {event.excerpt ? <p>{event.excerpt}</p> : null}
          </Link>
          {info.length > 0 ? (
            <div className={s.list}>
              <h3 className={s.listTitle}>Info Gunung Rizki</h3>
              {info.map((a, k) => (
                <Link
                  key={a.slug}
                  href={`/artikel/${a.slug}`}
                  className={s.card}
                >
                  <Cover a={a} index={k + 1} sizes="140px" />
                  <div>
                    <Meta a={a} />
                    <h3>{a.title}</h3>
                  </div>
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      ) : (
        <div className={s.empty} role={unavailable ? "status" : undefined}>
          <p>
            {unavailable
              ? "Artikel belum dapat dimuat saat ini."
              : "Belum ada artikel yang diterbitkan."}
          </p>
          <Link href="/artikel" className={s.emptyLink}>
            Kunjungi halaman artikel
          </Link>
        </div>
      )}
    </section>
  );
}

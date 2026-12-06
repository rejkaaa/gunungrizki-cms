"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ArticleArt from "../../../illustrations/ArticleArt";
import card from "../../../artikel/Arsip.module.css";
import s from "./ArticleFeed.module.css";

const INTERVAL = 5000;

export type ArticleFeedCardImage = {
  src: string;
  alt: string;
  objectPosition?: string;
};

export function ArticleFeedCard({
  title,
  slug,
  categoryName,
  publishedAt,
  images,
  index,
  hrefBasePath,
  preview = false,
}: {
  title: string;
  slug: string;
  categoryName?: string;
  publishedAt: string | null;
  images: ArticleFeedCardImage[];
  index: number;
  hrefBasePath: string;
  preview?: boolean;
}) {
  const [activeImage, setActiveImage] = useState(0);
  const [paused, setPaused] = useState(false);
  const date = publishedAt
    ? new Date(publishedAt).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

  useEffect(() => {
    if (images.length < 2 || paused) return;
    const timer = window.setInterval(
      () => setActiveImage((current) => (current + 1) % images.length),
      INTERVAL,
    );
    return () => window.clearInterval(timer);
  }, [images.length, paused]);

  const go = (direction: number) => {
    setActiveImage((current) => (current + direction + images.length) % images.length);
  };
  const uid = slug.replace(/[^a-z0-9]/gi, "");
  const normalizedHrefBasePath = `/${hrefBasePath.replace(/^\/+|\/+$/g, "")}`;
  const articleHref = `${normalizedHrefBasePath}/${encodeURIComponent(slug)}`;

  return (
    <article
      className={`${card.card} ${card.vg}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className={card.media} aria-hidden={preview || undefined}>
        {images.length > 0 ? (
          images.map((image, imageIndex) => (
            <img
              key={`${image.src}-${imageIndex}`}
              src={image.src}
              alt={image.alt}
              loading={index === 0 && imageIndex === 0 ? "eager" : "lazy"}
              decoding="async"
              className={`${card.slide} ${imageIndex === activeImage ? card.slideOn : ""} ${s.feedImage}`}
              style={image.objectPosition ? { objectPosition: image.objectPosition } : undefined}
            />
          ))
        ) : (
          <ArticleArt index={index} uid={uid} />
        )}
        {images.length > 1 ? (
          <div className={card.nav}>
            <button type="button" aria-label="Gambar sebelumnya" disabled={preview} onClick={() => go(-1)}>
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Gambar berikutnya" disabled={preview} onClick={() => go(1)}>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
      <div className={card.body}>
        <div className={card.meta}>
          {categoryName ? <b>{categoryName}</b> : null}
          {date ? <time dateTime={publishedAt ?? undefined}>{date}</time> : null}
        </div>
        <h3>
          {preview ? (
            <span>{title}</span>
          ) : (
            <a className={card.stretch} href={articleHref}>{title}</a>
          )}
        </h3>
      </div>
    </article>
  );
}

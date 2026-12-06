"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ArticleArt from "../illustrations/ArticleArt";
import { mediaUrl, type Post } from "../../lib/api";
import { categoriesOfPost } from "../../lib/article-data";
import s from "./Arsip.module.css";

export type CardVariant = "f" | "s" | "w" | "g";

const INTERVAL = 5000; // ms per slide
const SIZES: Record<CardVariant, string> = {
  f: "(max-width: 860px) 100vw, 58vw",
  s: "(max-width: 860px) 100vw, 40vw",
  w: "(max-width: 860px) 100vw, 45vw",
  g: "(max-width: 860px) 100vw, 33vw",
};
const CLS: Record<CardVariant, string> = { f: s.vf, s: s.vs, w: s.vw, g: s.vg };

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

/** Kartu arsip. Gambar: galeri (bergeser otomatis bila lebih dari satu), featured image, lalu ilustrasi. */
export default function ArsipCard({ post, variant, index }: { post: Post; variant: CardVariant; index: number }) {
  const media = useMemo(() => {
    const g = (post.gallery ?? []).map((x) => x.media);
    return g.length > 0 ? g : post.featuredImage ? [post.featuredImage] : [];
  }, [post]);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const wide = variant === "f";
  const usesFeaturedImage = media.length > 0 && (post.gallery?.length ?? 0) === 0;

  useEffect(() => {
    if (media.length < 2 || paused) return;
    const t = setInterval(() => setI((v) => (v + 1) % media.length), INTERVAL);
    return () => clearInterval(t);
  }, [media.length, paused]);

  const go = (d: number) => setI((v) => (v + d + media.length) % media.length);
  const showText = variant === "f" || variant === "w";
  const categories = categoriesOfPost(post);

  return (
    <article
      className={`${s.card} ${CLS[variant]}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className={s.media}>
        {media.length > 0 ? (
          media.map((m, k) => (
            <Image
              key={k}
              src={mediaUrl(m, wide ? "large" : "medium")}
              alt={m.alt ?? post.title}
              fill
              sizes={SIZES[variant]}
              priority={index === 0 && k === 0}
              className={`${s.slide} ${k === i ? s.slideOn : ""}`}
              style={usesFeaturedImage && k === 0 ? {
                objectPosition: `${post.featuredImageFocalX ?? 50}% ${post.featuredImageFocalY ?? 50}%`,
              } : undefined}
            />
          ))
        ) : (
          <ArticleArt index={index} uid={post.slug.replace(/[^a-z0-9]/gi, "")} />
        )}
        {media.length > 1 ? (
          <div className={s.nav}>
            <button type="button" aria-label="Gambar sebelumnya" onClick={() => go(-1)}>
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button type="button" aria-label="Gambar berikutnya" onClick={() => go(1)}>
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
      <div className={s.body}>
        <div className={s.meta}>
          {categories.map((category) => <b key={category.id}>{category.name}</b>)}
          {post.publishedAt ? <time dateTime={post.publishedAt}>{fmtDate(post.publishedAt)}</time> : null}
        </div>
        <h3>
          <Link href={`/artikel/${post.slug}`} className={s.stretch}>
            {post.title}
          </Link>
        </h3>
        {showText && post.excerpt ? <p>{post.excerpt}</p> : null}
      </div>
    </article>
  );
}

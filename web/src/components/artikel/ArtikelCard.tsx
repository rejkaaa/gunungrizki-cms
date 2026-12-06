"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import ArticleArt from "@/components/illustrations/ArticleArt";
import { mediaUrl, type Post } from "@/lib/api";
import { categoriesOfPost } from "@/lib/article-data";
import s from "./ArtikelDetail.module.css";

const INTERVAL = 2000;

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

/**
 * Kartu artikel dengan gambar galeri, featured image, atau ilustrasi perbukitan sebagai fallback.
 */
export default function ArtikelCard({ post, index = 0 }: { post: Post; index?: number }) {
  const media = useMemo(() => {
    const g = (post.gallery ?? []).map((x) => x.media);
    return g.length > 0 ? g : post.featuredImage ? [post.featuredImage] : [];
  }, [post]);
  const [i, setI] = useState(0);
  const href = `/artikel/${post.slug}`;
  const usesFeaturedImage = media.length > 0 && (post.gallery?.length ?? 0) === 0;

  useEffect(() => {
    if (media.length < 2) return;
    const t = setInterval(() => setI((v) => (v + 1) % media.length), INTERVAL);
    return () => clearInterval(t);
  }, [media.length]);

  const go = (d: number) => setI((v) => (v + d + media.length) % media.length);
  const categories = categoriesOfPost(post);

  return (
    <article className={s.card}>
      <div className={s.media}>
        {media.length > 0 ? (
          media.map((m, k) => (
            <Image
              key={k}
              src={mediaUrl(m, "medium")}
              alt={m.alt ?? post.title}
              fill
              sizes="(max-width: 640px) 100vw, 33vw"
              className={`${s.slide} ${k === i ? s.slideOn : ""}`}
              style={usesFeaturedImage && k === 0 ? {
                objectPosition: `${post.featuredImageFocalX ?? 50}% ${post.featuredImageFocalY ?? 50}%`,
              } : undefined}
            />
          ))
        ) : (
          <ArticleArt index={index} uid={post.slug.replace(/[^a-z0-9]/gi, "")} />
        )}
        <Link href={href} className={s.mediaLink} tabIndex={-1} aria-hidden="true" />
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
      <div className={s.cmeta}>
        {categories.map((category) => <b key={category.id}>{category.name}</b>)}
        {post.publishedAt ? <time dateTime={post.publishedAt}>{fmtDate(post.publishedAt)}</time> : null}
      </div>
      <h3>
        <Link href={href}>{post.title}</Link>
      </h3>
      {post.excerpt ? <p>{post.excerpt}</p> : null}
    </article>
  );
}

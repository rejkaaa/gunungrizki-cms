"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { mediaUrl, type Post } from "@/lib/api";
import { ChevronLeft, ChevronRight } from "lucide-react";
import TopographicLines from "@/components/home/TopographicLines";

export function ArticleCard({ post }: { post: Post }) {
  const gallery = (post.gallery ?? [])
    .map(({ media }) => media)
    .filter(Boolean);
  const slides =
    gallery.length > 0
      ? gallery
      : post.featuredImage
        ? [post.featuredImage]
        : [];
  const [activeIndex, setActiveIndex] = useState(0);
  const [outgoingIndex, setOutgoingIndex] = useState<number | null>(null);
  const [incomingReady, setIncomingReady] = useState(false);
  const activeIndexRef = useRef(0);
  const transitionTimer = useRef<number | null>(null);

  const showIndex = useCallback(
    (requestedIndex: number) => {
      if (slides.length < 2) return;

      const nextIndex = (requestedIndex + slides.length) % slides.length;
      const currentIndex = activeIndexRef.current;
      if (nextIndex === currentIndex) return;

      activeIndexRef.current = nextIndex;
      setOutgoingIndex(currentIndex);
      setActiveIndex(nextIndex);

      if (transitionTimer.current !== null) {
        window.clearTimeout(transitionTimer.current);
        transitionTimer.current = null;
      }
      setIncomingReady(false);
    },
    [slides.length],
  );

  useEffect(() => {
    if (slides.length < 2) return;

    const timer = window.setInterval(() => {
      showIndex(activeIndexRef.current + 1);
    }, 2000);

    return () => window.clearInterval(timer);
  }, [showIndex, slides.length]);

  useEffect(
    () => () => {
      if (transitionTimer.current !== null) {
        window.clearTimeout(transitionTimer.current);
      }
    },
    [],
  );

  const showImage = (offset: number) => {
    showIndex(activeIndexRef.current + offset);
  };

  const finishCrossfade = (imageIndex: number) => {
    if (outgoingIndex === null || activeIndexRef.current !== imageIndex) return;

    setIncomingReady(true);
    if (transitionTimer.current !== null) {
      window.clearTimeout(transitionTimer.current);
    }
    transitionTimer.current = window.setTimeout(() => {
      setOutgoingIndex(null);
      setIncomingReady(false);
      transitionTimer.current = null;
    }, 700);
  };

  return (
    <article className="group overflow-hidden border-t border-[#c8d0cb] transition-colors duration-300 hover:border-oranye-tombol">
      <div className="relative aspect-[16/10] overflow-hidden bg-[#dce1de]">
        {slides.length > 0 ? (
          <>
            {outgoingIndex !== null && slides[outgoingIndex] && (
              <Image
                key={`outgoing-${slides[outgoingIndex].id}`}
                src={mediaUrl(slides[outgoingIndex], "medium")}
                alt=""
                aria-hidden="true"
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover"
              />
            )}
            <Image
              key={slides[activeIndex].id}
              src={mediaUrl(slides[activeIndex], "medium")}
              alt={slides[activeIndex].alt ?? `Dokumentasi ${post.title}`}
              fill
              sizes="(max-width: 768px) 100vw, 33vw"
              onLoad={() => finishCrossfade(activeIndex)}
              className={`object-cover transition duration-700 group-hover:scale-[1.025] ${outgoingIndex !== null ? (incomingReady ? "gallery-image-crossfade" : "opacity-0") : ""}`}
            />
          </>
        ) : (
          <TopographicLines
            seed={post.id}
            className="gr-contour absolute inset-0"
          />
        )}

        {slides.length > 1 && (
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/45 to-transparent px-3 pb-3 pt-8 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
            <button
              type="button"
              onClick={() => showImage(-1)}
              aria-label="Gambar galeri sebelumnya"
              className="grid h-9 w-9 place-items-center border border-white/60 bg-black/20 text-xl leading-none text-white backdrop-blur-sm transition-colors hover:bg-black/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <ChevronLeft/>
            </button>
            <span
              className="font-mono text-[10px] tracking-[0.12em] text-white"
              aria-hidden="true"
            >
              {String(activeIndex + 1).padStart(2, "0")} /{" "}
              {String(slides.length).padStart(2, "0")}
            </span>
            <button
              type="button"
              onClick={() => showImage(1)}
              aria-label="Gambar galeri berikutnya"
              className="grid h-9 w-9 place-items-center border border-white/60 bg-black/20 text-xl leading-none text-white backdrop-blur-sm transition-colors hover:bg-black/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <ChevronRight/>
            </button>
          </div>
        )}
      </div>

      <div className="py-5">
        <div>
          {post.category && (
            <span className="mb-2 inline-block border-b border-oranye-tombol pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-oranye-tombol">
              {post.category.name}
            </span>
          )}
          {post.publishedAt && (
            <time
              dateTime={post.publishedAt}
              className="ml-1 text-xs text-kabut"
            >
              {new Date(post.publishedAt).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </time>
          )}
        </div>

        <Link href={`/artikel/${post.slug}`} className="block">
          <h3 className="mt-2 line-clamp-2 font-serif text-2xl font-medium leading-tight tracking-[-0.025em] text-basalt transition-colors group-hover:text-oranye-tombol">
            {post.title}
          </h3>
          {post.excerpt && (
            <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-kabut">
              {post.excerpt}
            </p>
          )}
        </Link>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "NewsArticle",
            headline: post.title,
            datePublished: post.publishedAt,
            author: { "@type": "Person", name: post.author.name },
            publisher: {
              "@type": "Organization",
              name: "PT BPR Gunung Rizki Pusaka Utama",
            },
            image: slides.map((media) => mediaUrl(media, "large")),
          }),
        }}
      />
    </article>
  );
}

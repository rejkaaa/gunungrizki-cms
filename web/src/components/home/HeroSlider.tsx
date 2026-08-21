"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { SliderItem } from "@/lib/api";
import { mediaUrl } from "@/lib/api";

export function HeroSlider({ slides }: { slides: SliderItem[] }) {
  const [aktif, setAktif] = useState(0);

  useEffect(() => {
    if (slides.length <= 1) return;

    const timer = setInterval(() => {
      setAktif((i) => (i + 1) % slides.length);
    }, 6000);

    return () => clearInterval(timer);
  }, [slides.length]);

  if (slides.length === 0) return null;

  return (
    <section className="relative aspect-[21/9] max-h-[520px] w-full overflow-hidden bg-slate-100">
      {slides.map((slide, i) => (
        <div
          key={slide.id}
          className={`absolute inset-0 transition-opacity duration-700 ${
            i === aktif ? "opacity-100" : "opacity-0"
          }`}
          aria-hidden={i !== aktif}
        >
          <Image
            src={mediaUrl(slide.image)}
            alt={slide.image.alt ?? slide.title ?? ""}
            fill
            sizes="100vw"
            priority={i === 0}
            className="object-cover"
          />

          {(slide.title || slide.subtitle) && (
            <div className="absolute inset-0 bg-gradient-to-r from-slate-900/70 to-transparent">
              <div className="mx-auto flex h-full max-w-6xl flex-col justify-center px-4">
                {slide.title && (
                  <h2 className="max-w-xl text-2xl font-bold text-white sm:text-4xl">
                    {slide.title}
                  </h2>
                )}
                {slide.subtitle && (
                  <p className="mt-3 max-w-lg text-white/90">
                    {slide.subtitle}
                  </p>
                )}
                {slide.linkUrl && (
                  <Link
                    href={slide.linkUrl}
                    className="mt-6 w-fit rounded-md bg-white px-5 py-2.5 text-sm font-medium text-sky-800 hover:bg-sky-50"
                  >
                    {slide.linkText ?? "Selengkapnya"}
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      ))}

      {slides.length > 1 && (
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setAktif(i)}
              aria-label={`Tampilkan slide ${i + 1}`}
              className={`h-2 rounded-full transition-all ${
                i === aktif ? "w-6 bg-white" : "w-2 bg-white/60"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

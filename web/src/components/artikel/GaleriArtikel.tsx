"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import { mediaUrl, type Media } from "@/lib/api";
import { lockSmoothScroll } from "@/lib/smooth-scroll";

export function GaleriArtikel({ foto }: { foto: Media[] }) {
  const [aktif, setAktif] = useState<number | null>(null);
  const [bisaKiri, setBisaKiri] = useState(false);
  const [bisaKanan, setBisaKanan] = useState(false);
  const strip = useRef<HTMLDivElement>(null);

  // Perbarui status tombol geser
  function periksaPosisi() {
    const el = strip.current;
    if (!el) return;

    setBisaKiri(el.scrollLeft > 8);
    setBisaKanan(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }

  useEffect(() => {
    periksaPosisi();

    const el = strip.current;
    if (!el) return;

    el.addEventListener("scroll", periksaPosisi, { passive: true });
    window.addEventListener("resize", periksaPosisi);

    return () => {
      el.removeEventListener("scroll", periksaPosisi);
      window.removeEventListener("resize", periksaPosisi);
    };
  }, [foto.length]);

  function geser(arah: -1 | 1) {
    const el = strip.current;
    if (!el) return;

    // Geser sejauh lebar area terlihat, dikurangi sedikit agar ada tumpang tindih
    el.scrollBy({ left: arah * (el.clientWidth * 0.8), behavior: "smooth" });
  }

  // Navigasi keyboard saat lightbox terbuka
  useEffect(() => {
    if (aktif === null) return;

    function tombol(e: KeyboardEvent) {
      if (e.key === "Escape") setAktif(null);
      if (e.key === "ArrowRight") setAktif((i) => ((i ?? 0) + 1) % foto.length);
      if (e.key === "ArrowLeft")
        setAktif((i) => ((i ?? 0) - 1 + foto.length) % foto.length);
    }

    window.addEventListener("keydown", tombol);
    const previousOverflow = document.body.style.overflow;
    const unlockScroll = lockSmoothScroll();
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", tombol);
      document.body.style.overflow = previousOverflow;
      unlockScroll();
    };
  }, [aktif, foto.length]);

  if (foto.length === 0) return null;

  return (
    <section className="mt-12">
      <h2 className="mb-4 text-lg font-semibold text-slate-800">
        Dokumentasi
        <span className="ml-2 text-sm font-normal text-slate-500">
          {foto.length} foto
        </span>
      </h2>

      <div className="relative">
        {/* Strip foto */}
        <div
          ref={strip}
          className="galeri-strip flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-2"
          data-lenis-prevent
        >
          {foto.map((media, i) => (
            <button
              key={media.id}
              onClick={() => setAktif(i)}
              className="relative aspect-square w-[calc((100%-1.5rem)/3)] shrink-0 snap-start overflow-hidden rounded-md bg-slate-100"
            >
              <Image
                src={mediaUrl(media, "medium")}
                alt={media.alt ?? ""}
                fill
                sizes="(max-width: 640px) 45vw, 250px"
                className="object-cover transition duration-300 hover:scale-105"
              />
            </button>
          ))}
        </div>

        {/* Tombol geser kiri */}
        {bisaKiri && (
          <button
            onClick={() => geser(-1)}
            aria-label="Geser ke kiri"
            className="absolute left-1 top-1/2 -translate-y-1/2 rounded-full bg-white/95 p-2 text-slate-700 shadow-md transition hover:bg-white"
          >
            <ChevronLeft size={20} />
          </button>
        )}

        {/* Tombol geser kanan */}
        {bisaKanan && (
          <button
            onClick={() => geser(1)}
            aria-label="Geser ke kanan"
            className="absolute right-1 top-1/2 -translate-y-1/2 rounded-full bg-white/95 p-2 text-slate-700 shadow-md transition hover:bg-white"
          >
            <ChevronRight size={20} />
          </button>
        )}
      </div>

      {/* Lightbox */}
      {aktif !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/90 p-4"
          data-lenis-prevent
          onClick={() => setAktif(null)}
        >
          <button
            onClick={() => setAktif(null)}
            aria-label="Tutup"
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <X size={22} />
          </button>

          {foto.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setAktif((i) => ((i ?? 0) - 1 + foto.length) % foto.length);
              }}
              aria-label="Foto sebelumnya"
              className="absolute left-4 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"
            >
              <ChevronLeft size={24} />
            </button>
          )}

          <div
            className="relative max-h-[85vh] w-full max-w-4xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[4/3]">
              <Image
                src={mediaUrl(foto[aktif])}
                alt={foto[aktif].alt ?? ""}
                fill
                sizes="90vw"
                className="object-contain"
              />
            </div>

            <p className="mt-3 text-center text-sm text-white/70">
              {aktif + 1} dari {foto.length}
              {foto[aktif].alt && `, ${foto[aktif].alt}`}
            </p>
          </div>

          {foto.length > 1 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setAktif((i) => ((i ?? 0) + 1) % foto.length);
              }}
              aria-label="Foto berikutnya"
              className="absolute right-4 rounded-full bg-white/10 p-3 text-white hover:bg-white/20"
            >
              <ChevronRight size={24} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}

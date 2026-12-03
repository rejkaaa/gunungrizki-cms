"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Detail teknis hanya untuk pengembang, tidak ditampilkan ke pengunjung.
    console.error(error);
  }, [error]);

  return (
    <div className="editorial-shell max-w-2xl py-28 text-center">
      <AlertTriangle size={34} strokeWidth={1.8} className="mx-auto mb-6 text-oranye-tombol" />

      <h1 className="font-serif text-4xl font-medium tracking-[-0.04em] text-basalt sm:text-5xl">
        Halaman sedang tidak dapat dimuat
      </h1>

      <p className="mx-auto mt-4 max-w-[48ch] leading-relaxed text-kabut">
        Terjadi gangguan sementara pada sistem kami. Silakan coba beberapa saat
        lagi.
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          onClick={reset}
          className="bg-basalt px-5 py-3 text-xs font-medium text-white transition-colors hover:bg-oranye-tombol active:translate-y-px"
        >
          Coba lagi
        </button>

        <Link
          href="/"
          className="border border-[#aeb7b3] px-5 py-3 text-xs text-basalt transition-colors hover:border-basalt"
        >
          Ke beranda
        </Link>
      </div>

      {error.digest && (
        <p className="mt-10 text-xs text-slate-400">
          Kode rujukan: {error.digest}
        </p>
      )}
    </div>
  );
}

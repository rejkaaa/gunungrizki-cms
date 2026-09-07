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
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <AlertTriangle size={40} className="mx-auto mb-5 text-amber-500" />

      <h1 className="text-2xl font-bold text-slate-800">
        Halaman sedang tidak dapat dimuat
      </h1>

      <p className="mt-3 text-slate-600">
        Terjadi gangguan sementara pada sistem kami. Silakan coba beberapa saat
        lagi.
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          onClick={reset}
          className="rounded-md bg-sky-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-sky-800"
        >
          Coba lagi
        </button>

        <Link
          href="/"
          className="rounded-md border border-slate-300 px-5 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50"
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

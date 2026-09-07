import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <FileQuestion size={40} className="mx-auto mb-5 text-slate-400" />

      <h1 className="text-2xl font-bold text-slate-800">
        Halaman tidak ditemukan
      </h1>

      <p className="mt-3 text-slate-600">
        Halaman yang Anda cari mungkin sudah dipindahkan atau tidak lagi
        tersedia.
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-md bg-sky-700 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-sky-800"
        >
          Ke beranda
        </Link>

        <Link
          href="/artikel"
          className="rounded-md border border-slate-300 px-5 py-2.5 text-sm text-slate-700 transition hover:bg-slate-50"
        >
          Lihat artikel
        </Link>
      </div>
    </div>
  );
}

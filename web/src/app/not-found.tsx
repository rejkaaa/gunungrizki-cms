import Link from "next/link";
import { FileQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <div className="editorial-shell max-w-2xl py-28 text-center">
      <FileQuestion size={34} strokeWidth={1.8} className="mx-auto mb-6 text-oranye-tombol" />

      <h1 className="font-serif text-4xl font-medium tracking-[-0.04em] text-basalt sm:text-5xl">
        Halaman tidak ditemukan
      </h1>

      <p className="mx-auto mt-4 max-w-[48ch] leading-relaxed text-kabut">
        Halaman yang Anda cari mungkin sudah dipindahkan atau tidak lagi
        tersedia.
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="bg-basalt px-5 py-3 text-xs font-medium text-white transition-colors hover:bg-oranye-tombol active:translate-y-px"
        >
          Ke beranda
        </Link>

        <Link
          href="/artikel"
          className="border border-[#aeb7b3] px-5 py-3 text-xs text-basalt transition-colors hover:border-basalt"
        >
          Lihat artikel
        </Link>
      </div>
    </div>
  );
}

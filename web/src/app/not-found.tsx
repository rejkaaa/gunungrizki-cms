import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <p className="text-sm font-medium text-sky-700">404</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-800">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-3 text-slate-600">
        Halaman yang Anda cari mungkin sudah dipindahkan atau dihapus.
      </p>
      <Link
        href="/"
        className="mt-8 inline-block rounded-md bg-sky-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-sky-800"
      >
        Kembali ke beranda
      </Link>
    </div>
  );
}

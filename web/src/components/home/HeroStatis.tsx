import Link from "next/link";

export function HeroStatis() {
  return (
    <section className="border-b border-slate-200 bg-gradient-to-b from-sky-50 to-white">
      <div className="mx-auto max-w-6xl px-4 py-20">
        <h1 className="max-w-2xl text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
          Melayani kebutuhan keuangan masyarakat dan pelaku usaha
        </h1>
        <p className="mt-4 max-w-xl text-slate-600">
          PT BPR Gunung Rizki Pusaka Utama menyediakan layanan tabungan,
          deposito, dan kredit. Terdaftar dan diawasi Otoritas Jasa Keuangan.
        </p>
        <Link
          href="/produk"
          className="mt-8 inline-block rounded-md bg-sky-700 px-6 py-3 text-sm font-medium text-white hover:bg-sky-800"
        >
          Lihat produk kami
        </Link>
      </div>
    </section>
  );
}

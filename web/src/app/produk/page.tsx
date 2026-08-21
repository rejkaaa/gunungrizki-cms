import type { Metadata } from "next";
import Link from "next/link";
import { getPublishedProducts } from "@/lib/api";

export const metadata: Metadata = {
  title: "Produk",
  description:
    "Layanan tabungan, deposito, dan kredit dari BPR Gunung Rizki Pusaka Utama.",
};

const LABEL: Record<string, string> = {
  TABUNGAN: "Tabungan",
  DEPOSITO: "Deposito",
  KREDIT: "Kredit",
};

export default async function ProdukPage() {
  const grouped = await getPublishedProducts();

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="text-2xl font-bold text-slate-800">Produk</h1>
      <p className="mt-2 text-slate-600">
        Pilihan layanan keuangan untuk kebutuhan Anda.
      </p>

      {Object.entries(LABEL).map(([type, label]) => {
        const items = grouped?.[type] ?? [];

        if (items.length === 0) return null;

        return (
          <section key={type} className="mt-10">
            <h2 className="text-lg font-semibold text-slate-800">{label}</h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {items.map((product) => (
                <Link
                  key={product.id}
                  href={`/produk/${product.slug}`}
                  className="rounded-lg border border-slate-200 p-5 transition hover:border-sky-300 hover:shadow-sm"
                >
                  <h3 className="font-semibold text-slate-800">
                    {product.name}
                  </h3>
                  {product.summary && (
                    <p className="mt-2 text-sm text-slate-600">
                      {product.summary}
                    </p>
                  )}
                  <span className="mt-3 inline-block text-sm text-sky-700">
                    Selengkapnya &rarr;
                  </span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

import Link from "next/link";
import { ArticleCard } from "@/components/ArticleCard";
import {
  getPublishedProducts,
  getPublishedPosts,
  getActiveSliders,
} from "@/lib/api";
import { HeroSlider } from "@/components/home/HeroSlider";
import { HeroStatis } from "@/components/home/HeroStatis";
import { BelumAdaKonten, GagalMemuat } from "@/components/StatusKonten";

const LABEL: Record<string, string> = {
  TABUNGAN: "Tabungan",
  DEPOSITO: "Deposito",
  KREDIT: "Kredit",
};

export default async function HomePage() {
  const [posts, grouped, slides] = await Promise.all([
    getPublishedPosts(),
    getPublishedProducts(),
    getActiveSliders(),
  ]);

  const terbaru = posts?.slice(0, 3) ?? [];
  const produkGagal = grouped === null;
  const artikelGagal = posts === null;
  const sorotan = Object.entries(LABEL)
    .map(([type, label]) => ({
      label,
      pertama: grouped?.[type]?.[0] ?? null,
    }))
    .filter((item) => item.pertama);

  return (
    <>
      {slides && slides.length > 0 ? (
        <HeroSlider slides={slides} />
      ) : (
        <HeroStatis />
      )}

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-xl font-bold text-slate-800">Produk</h2>

        {produkGagal ? (
          <GagalMemuat pesan="Informasi produk sedang tidak dapat dimuat" />
        ) : sorotan.length === 0 ? (
          <BelumAdaKonten pesan="Informasi produk akan segera tersedia." />
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            {sorotan.map(({ label, pertama }) => (
              <Link
                key={label}
                href={`/produk/${pertama!.slug}`}
                className="..."
              >
                <h3>{label}</h3>
                <p>{pertama!.summary}</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16">
        <div className="flex items-end justify-between">
          <h2 className="text-xl font-bold text-slate-800">Artikel terbaru</h2>
          <Link
            href="/artikel"
            className="text-sm text-sky-700 hover:underline"
          >
            Lihat semua
          </Link>
        </div>

        {artikelGagal ? (
          <GagalMemuat pesan="Artikel terbaru sedang tidak dapat dimuat" />
        ) : terbaru.length === 0 ? (
          <BelumAdaKonten pesan="Belum ada artikel yang diterbitkan." />
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {terbaru.map((post) => (
              <ArticleCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

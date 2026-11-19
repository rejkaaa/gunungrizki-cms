import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { getProductBySlug, getProductCategoryBySlug, mediaUrl } from "@/lib/api";
import TopographicLines from "@/components/illustrations/TopographicLines";
import DynamicProductCategoryPage from "@/components/products/DynamicProductCategoryPage";

type Props = { params: Promise<{ slug: string }> };

function formatNominal(value: string | null) {
  return value ? `Rp ${Number(value).toLocaleString("id-ID")}` : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await getProductCategoryBySlug(slug);
  if (category) {
    return {
      title: category.name,
      description: category.description ?? `Daftar produk kategori ${category.name} BPR Gunung Rizki.`,
    };
  }

  const product = await getProductBySlug(slug);
  if (!product) return { title: "Produk tidak ditemukan" };

  return {
    title: product.name,
    description: product.summary ?? product.content.replace(/<[^>]*>/g, "").slice(0, 155),
  };
}

export default async function ProdukDetailPage({ params }: Props) {
  const { slug } = await params;
  const category = await getProductCategoryBySlug(slug);
  if (category) return <DynamicProductCategoryPage slug={slug} categoryData={category} />;

  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const requirements = product.requirements ?? [];
  const benefits = product.benefits ?? [];
  const typeLabel = product.category.name;

  return (
    <div className="bg-kertas">
      <div className="editorial-shell pb-12 pt-[calc(var(--gr-header-h)+2rem)] lg:pb-16 lg:pt-[calc(var(--gr-header-h)+2.5rem)]">
        <nav className="text-xs text-kabut" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-navy">Beranda</Link>
          <span className="mx-2">/</span>
          <span>Produk</span>
          <span className="mx-2">/</span>
          <Link href={`/produk/${product.category.slug}`} className="hover:text-navy">
            {typeLabel}
          </Link>
          <span className="mx-2">/</span>
          <span className="text-basalt">{product.name}</span>
        </nav>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_0.9fr] lg:items-center">
          <div>
            <span className="technical-label inline-flex border-b border-oranye-tombol pb-1 text-oranye-tombol">
              {typeLabel}
            </span>
            <h1 className="mt-5 max-w-2xl font-serif text-4xl font-medium leading-[1.08] tracking-[-0.045em] text-basalt sm:text-6xl">
              {product.name}
            </h1>
            {product.summary && <p className="mt-5 max-w-xl text-lg leading-relaxed text-kabut">{product.summary}</p>}
            <Link href="#detail-produk" className="mt-7 inline-flex items-center border border-basalt px-5 py-3 text-xs font-medium text-basalt transition-colors hover:bg-basalt hover:text-white active:translate-y-px">
              Lihat detail produk <span className="ml-2" aria-hidden="true">↓</span>
            </Link>
          </div>

          <div className="gr-product-detail__media">
            {product.featuredImage ? (
              <Image
                src={mediaUrl(product.featuredImage, "large")}
                alt={product.featuredImage.alt ?? product.name}
                fill
                sizes="(max-width: 1024px) 100vw, 45vw"
                priority
                className="object-cover"
              />
            ) : (
              <TopographicLines seed={product.slug} />
            )}
          </div>
        </div>

        <div id="detail-produk" className="mt-12 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="border-y border-[#d6dcd8] py-7 sm:py-9">
            <div className="article-body" dangerouslySetInnerHTML={{ __html: product.content }} />

            {requirements.length > 0 && (
              <section className="mt-10 border-t border-[#d6dcd8] pt-8">
                <h2 className="font-serif text-2xl font-medium text-basalt">Persyaratan</h2>
                <ul className="mt-4 space-y-3">
                  {requirements.map((item) => (
                    <li key={item.id} className="flex gap-3 text-kabut">
                      <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center border border-[#b8c1bc] text-xs font-bold text-oranye-tombol">✓</span>
                      {item.text}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {benefits.length > 0 && (
              <section className="mt-10 border-t border-[#d6dcd8] pt-8">
                <h2 className="font-serif text-2xl font-medium text-basalt">Keunggulan</h2>
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  {benefits.map((item) => (
                  <li key={item.id} className="border-t border-[#d6dcd8] py-4 text-sm leading-relaxed text-kabut">{item.text}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {(product.interestRate || product.minimumAmount || product.adminFee || product.tenorMonthsMin || product.tenorMonthsMax) && (
            <aside className="h-fit border-t-2 border-oranye-tombol bg-[#e8ece9] p-6 text-basalt sm:p-8">
              <p className="technical-label">Ringkasan produk</p>
              <dl className="mt-5 divide-y divide-[#c8d0cb]">
                {product.interestRate && (
                  <div className="flex justify-between gap-4 py-4">
                    <dt className="text-kabut">Suku bunga</dt>
                    <dd className="text-right font-semibold">{product.interestRate}%<span className="block text-xs font-normal text-kabut">{product.interestNote ?? "per tahun"}</span></dd>
                  </div>
                )}
                {product.minimumAmount && <div className="flex justify-between gap-4 py-4"><dt className="text-kabut">Setoran minimum</dt><dd className="font-semibold">{formatNominal(product.minimumAmount)}</dd></div>}
                {product.adminFee && <div className="flex justify-between gap-4 py-4"><dt className="text-kabut">Biaya admin</dt><dd className="font-semibold">{formatNominal(product.adminFee)}</dd></div>}
                {(product.tenorMonthsMin || product.tenorMonthsMax) && <div className="flex justify-between gap-4 py-4"><dt className="text-kabut">Tenor</dt><dd className="font-semibold">{product.tenorMonthsMin && product.tenorMonthsMax ? `${product.tenorMonthsMin}-${product.tenorMonthsMax} bulan` : product.tenorMonthsMin ? `Mulai ${product.tenorMonthsMin} bulan` : `Maks. ${product.tenorMonthsMax} bulan`}</dd></div>}
              </dl>
              <a href="https://wa.me/6281226620088" target="_blank" rel="noopener noreferrer" className="mt-5 block bg-basalt px-5 py-3 text-center text-xs font-semibold text-white transition-colors hover:bg-oranye-tombol">
                Konsultasikan kebutuhan Anda
              </a>
            </aside>
          )}
        </div>

        <p className="mt-8 border-l-2 border-oranye-tombol bg-[#e8ece9] px-4 py-3 text-sm text-kabut">
          Informasi dapat berubah sewaktu-waktu. Hubungi kantor kami untuk informasi terkini.
        </p>
      </div>
    </div>
  );
}

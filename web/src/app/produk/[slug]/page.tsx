import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { getProductBySlug, mediaUrl } from "@/lib/api";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) return { title: "Produk tidak ditemukan" };

  return {
    title: product.name,
    description:
      product.summary ?? product.content.replace(/<[^>]*>/g, "").slice(0, 155),
  };
}

export default async function ProdukDetailPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <nav className="text-sm text-slate-500">
        <Link href="/" className="hover:text-sky-700">
          Beranda
        </Link>
        <span className="mx-2">/</span>
        <Link href="/produk" className="hover:text-sky-700">
          Produk
        </Link>
        <span className="mx-2">/</span>
        <span className="text-slate-700">{product.name}</span>
      </nav>

      <h1 className="mt-4 text-3xl font-bold text-slate-900">{product.name}</h1>

      {product.summary && (
        <p className="mt-3 text-lg text-slate-600">{product.summary}</p>
      )}

      {product.featuredImage && (
        <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-lg bg-slate-100">
          <Image
            src={mediaUrl(product.featuredImage, "large")}
            alt={product.featuredImage.alt ?? product.name}
            fill
            sizes="(max-width: 768px) 100vw, 768px"
            priority
            className="object-cover"
          />
        </div>
      )}

      <div
        className="article-body mt-8"
        dangerouslySetInnerHTML={{ __html: product.content }}
      />

      <p className="mt-12 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
        Informasi dapat berubah sewaktu-waktu. Hubungi kantor kami untuk
        informasi terkini.
      </p>
    </div>
  );
}

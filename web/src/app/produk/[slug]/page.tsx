import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductCategoryBySlug } from "@/lib/api";
import { shareImages } from "@/lib/site-settings";
import DynamicProductCategoryPage from "@/components/products/DynamicProductCategoryPage";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await getProductCategoryBySlug(slug);
  if (!category) return { title: "Produk tidak ditemukan" };
  const title = category.metaTitle || category.name;
  const description =
    category.metaDescription ||
    category.description ||
    `Daftar produk kategori ${category.name} BPR Gunung Rizki.`;
  const images = await shareImages(category.ogImage, category.image);
  return {
    title,
    description,
    alternates: { canonical: `/produk/${category.slug}` },
    openGraph: { title, description, images },
    twitter: {
      card: images.length ? "summary_large_image" : "summary",
      title,
      description,
      images: images.map((image) => image.url),
    },
  };
}

export default async function ProdukKategoriPage({ params }: Props) {
  const { slug } = await params;
  const category = await getProductCategoryBySlug(slug);
  if (!category) notFound();
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Beranda", path: "/" },
          { name: category.name, path: `/produk/${category.slug}` },
        ])}
      />
      <DynamicProductCategoryPage slug={slug} categoryData={category} />
    </>
  );
}

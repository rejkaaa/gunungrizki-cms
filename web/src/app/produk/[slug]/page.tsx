import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug, getProductCategoryBySlug } from "@/lib/api";
import DynamicProductCategoryPage from "@/components/products/DynamicProductCategoryPage";
import ProductDetail from "@/components/products/ProductDetail";

type Props = { params: Promise<{ slug: string }> };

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

  return <ProductDetail product={product} />;
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductCategoryBySlug } from "@/lib/api";
import DynamicProductCategoryPage from "@/components/products/DynamicProductCategoryPage";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await getProductCategoryBySlug(slug);
  if (!category) return { title: "Produk tidak ditemukan" };
  return {
    title: category.name,
    description: category.description ?? `Daftar produk kategori ${category.name} BPR Gunung Rizki.`,
  };
}

export default async function ProdukKategoriPage({ params }: Props) {
  const { slug } = await params;
  const category = await getProductCategoryBySlug(slug);
  if (!category) notFound();
  return <DynamicProductCategoryPage slug={slug} categoryData={category} />;
}

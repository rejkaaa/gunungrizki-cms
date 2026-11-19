import type { Metadata } from "next";
import DynamicProductCategoryPage from "@/components/products/DynamicProductCategoryPage";
import { getProductCategoryBySlug } from "@/lib/api";

export async function generateMetadata(): Promise<Metadata> {
  const category = await getProductCategoryBySlug("kredit");
  return {
    title: category?.name ?? "Kredit",
    description: category?.description ?? "Daftar produk kredit BPR Gunung Rizki Pusaka Utama.",
  };
}

export default async function KreditPage() {
  const category = await getProductCategoryBySlug("kredit");
  return <DynamicProductCategoryPage slug="kredit" categoryData={category} />;
}

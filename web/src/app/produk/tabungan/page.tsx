import type { Metadata } from "next";
import DynamicProductCategoryPage from "@/components/products/DynamicProductCategoryPage";
import { getProductCategoryBySlug } from "@/lib/api";

export async function generateMetadata(): Promise<Metadata> {
  const category = await getProductCategoryBySlug("tabungan");
  return {
    title: category?.name ?? "Tabungan",
    description: category?.description ?? "Daftar produk tabungan BPR Gunung Rizki Pusaka Utama.",
  };
}

export default async function TabunganPage() {
  const category = await getProductCategoryBySlug("tabungan");
  return <DynamicProductCategoryPage slug="tabungan" categoryData={category} />;
}

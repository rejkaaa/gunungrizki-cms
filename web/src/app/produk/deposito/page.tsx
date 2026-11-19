import type { Metadata } from "next";
import DynamicProductCategoryPage from "@/components/products/DynamicProductCategoryPage";
import { getProductCategoryBySlug } from "@/lib/api";

export async function generateMetadata(): Promise<Metadata> {
  const category = await getProductCategoryBySlug("deposito");
  return {
    title: category?.name ?? "Deposito",
    description: category?.description ?? "Daftar produk deposito BPR Gunung Rizki Pusaka Utama.",
  };
}

export default async function DepositoPage() {
  const category = await getProductCategoryBySlug("deposito");
  return <DynamicProductCategoryPage slug="deposito" categoryData={category} />;
}

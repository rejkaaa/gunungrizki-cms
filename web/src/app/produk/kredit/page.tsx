import type { Metadata } from "next";
import ProductCategoryPage from "@/components/products/ProductCategoryPage";

export const metadata: Metadata = {
  title: "Kredit",
  description: "Daftar produk kredit BPR Gunung Rizki Pusaka Utama.",
};

export default function KreditPage() {
  return <ProductCategoryPage slug="kredit" />;
}

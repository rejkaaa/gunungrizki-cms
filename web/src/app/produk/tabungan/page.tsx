import type { Metadata } from "next";
import ProductCategoryPage from "@/components/products/ProductCategoryPage";

export const metadata: Metadata = {
  title: "Tabungan",
  description: "Daftar produk tabungan BPR Gunung Rizki Pusaka Utama.",
};

export default function TabunganPage() {
  return <ProductCategoryPage slug="tabungan" />;
}

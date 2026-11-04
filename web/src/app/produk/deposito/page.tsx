import type { Metadata } from "next";
import ProductCategoryPage from "@/components/products/ProductCategoryPage";

export const metadata: Metadata = {
  title: "Deposito",
  description: "Daftar produk deposito BPR Gunung Rizki Pusaka Utama.",
};

export default function DepositoPage() {
  return <ProductCategoryPage slug="deposito" />;
}

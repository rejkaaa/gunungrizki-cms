import type { Metadata } from "next";
import DynamicProductCategoryPage from "@/components/products/DynamicProductCategoryPage";
import { getProductCategoryBySlug, mediaUrl } from "@/lib/api";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const category = await getProductCategoryBySlug("deposito");
  const title = category?.name ?? "Deposito";
  const description = category?.description ?? "Daftar produk deposito BPR Gunung Rizki Pusaka Utama.";
  return {
    title,
    description,
    alternates: { canonical: "/produk/deposito" },
    openGraph: {
      title,
      description,
      images: category?.image ? [{ url: mediaUrl(category.image, "large") }] : [],
    },
  };
}

export default async function DepositoPage() {
  const category = await getProductCategoryBySlug("deposito");
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Beranda", path: "/" },
          { name: category?.name ?? "Deposito", path: "/produk/deposito" },
        ])}
      />
      <DynamicProductCategoryPage slug="deposito" categoryData={category} />
    </>
  );
}

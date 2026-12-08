import type { Metadata } from "next";
import DynamicProductCategoryPage from "@/components/products/DynamicProductCategoryPage";
import { getProductCategoryBySlug, mediaUrl } from "@/lib/api";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const category = await getProductCategoryBySlug("tabungan");
  const title = category?.name ?? "Tabungan";
  const description = category?.description ?? "Daftar produk tabungan BPR Gunung Rizki Pusaka Utama.";
  return {
    title,
    description,
    alternates: { canonical: "/produk/tabungan" },
    openGraph: {
      title,
      description,
      images: category?.image ? [{ url: mediaUrl(category.image, "large") }] : [],
    },
  };
}

export default async function TabunganPage() {
  const category = await getProductCategoryBySlug("tabungan");
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Beranda", path: "/" },
          { name: category?.name ?? "Tabungan", path: "/produk/tabungan" },
        ])}
      />
      <DynamicProductCategoryPage slug="tabungan" categoryData={category} />
    </>
  );
}

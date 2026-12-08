import type { Metadata } from "next";
import DynamicProductCategoryPage from "@/components/products/DynamicProductCategoryPage";
import { getProductCategoryBySlug, mediaUrl } from "@/lib/api";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const category = await getProductCategoryBySlug("kredit");
  const title = category?.name ?? "Kredit";
  const description = category?.description ?? "Daftar produk kredit BPR Gunung Rizki Pusaka Utama.";
  return {
    title,
    description,
    alternates: { canonical: "/produk/kredit" },
    openGraph: {
      title,
      description,
      images: category?.image ? [{ url: mediaUrl(category.image, "large") }] : [],
    },
  };
}

export default async function KreditPage() {
  const category = await getProductCategoryBySlug("kredit");
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Beranda", path: "/" },
          { name: category?.name ?? "Kredit", path: "/produk/kredit" },
        ])}
      />
      <DynamicProductCategoryPage slug="kredit" categoryData={category} />
    </>
  );
}

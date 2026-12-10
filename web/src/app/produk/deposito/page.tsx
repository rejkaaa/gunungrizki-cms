import type { Metadata } from "next";
import DynamicProductCategoryPage from "@/components/products/DynamicProductCategoryPage";
import { getProductCategoryBySlug } from "@/lib/api";
import { shareImages } from "@/lib/site-settings";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const category = await getProductCategoryBySlug("deposito");
  const title = category?.metaTitle || category?.name || "Deposito";
  const description = category?.metaDescription || category?.description || "Daftar produk deposito BPR Gunung Rizki Pusaka Utama.";
  const images = await shareImages(category?.ogImage, category?.image);
  return {
    title,
    description,
    alternates: { canonical: "/produk/deposito" },
    openGraph: { title, description, images },
    twitter: {
      card: images.length ? "summary_large_image" : "summary",
      title,
      description,
      images: images.map((image) => image.url),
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

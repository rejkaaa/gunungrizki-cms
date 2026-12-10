import { mediaUrl, type Post, type Product } from "@/lib/api";
import { OFFICE_DEFAULT } from "@/lib/footer-data";

/** Pembangun data terstruktur (JSON-LD). Data perusahaan hanya dari OFFICE_DEFAULT, tidak ada yang dikarang. */

export const SITE_NAME = "BPR Gunung Rizki";

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001").replace(/\/$/, "");
}

/** Jalur situs menjadi URL absolut; URL absolut dibiarkan. */
export function absoluteUrl(pathOrUrl: string) {
  return /^https?:\/\//i.test(pathOrUrl) ? pathOrUrl : `${siteUrl()}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

function organizationRef() {
  return { "@type": "BankOrCreditUnion", "@id": `${siteUrl()}/#organisasi`, name: SITE_NAME };
}

export function organizationJsonLd() {
  const [street, locality] = OFFICE_DEFAULT.address.split(/,\s*/);
  return {
    "@context": "https://schema.org",
    "@type": "BankOrCreditUnion",
    "@id": `${siteUrl()}/#organisasi`,
    name: SITE_NAME,
    legalName: OFFICE_DEFAULT.legalName,
    alternateName: OFFICE_DEFAULT.formerName,
    url: siteUrl(),
    email: OFFICE_DEFAULT.email,
    telephone: OFFICE_DEFAULT.phone.href.replace(/^tel:/, ""),
    address: {
      "@type": "PostalAddress",
      streetAddress: street,
      ...(locality ? { addressLocality: locality } : {}),
      addressCountry: "ID",
    },
    sameAs: OFFICE_DEFAULT.socials.map((social) => social.href),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function articleJsonLd(post: Post) {
  const image = post.ogImage ?? post.featuredImage;
  const url = absoluteUrl(`/artikel/${post.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.metaTitle ?? post.title,
    mainEntityOfPage: url,
    url,
    ...(post.publishedAt
      ? { datePublished: post.publishedAt, dateModified: post.updatedAt ?? post.publishedAt }
      : {}),
    author: { "@type": "Person", name: post.author.name },
    publisher: organizationRef(),
    ...(image ? { image: [absoluteUrl(mediaUrl(image, "large"))] } : {}),
    inLanguage: "id-ID",
  };
}

export function productJsonLd(product: Product) {
  return {
    "@context": "https://schema.org",
    "@type": "FinancialProduct",
    name: product.name,
    url: absoluteUrl(`/produk/${product.slug}`),
    ...(product.summary ? { description: product.summary } : {}),
    category: product.category.name,
    provider: organizationRef(),
    ...(product.featuredImage ? { image: absoluteUrl(mediaUrl(product.featuredImage, "large")) } : {}),
  };
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPostBySlug, getRelatedPosts } from "@/lib/api";
import { shareImages } from "@/lib/site-settings";
import ArtikelDetailView from "@/components/artikel/ArtikelDetailView";
import JsonLd from "@/components/seo/JsonLd";
import { articleJsonLd, breadcrumbJsonLd } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    return { title: "Artikel tidak ditemukan" };
  }

  const judul = post.metaTitle ?? post.title;
  const description =
    post.metaDescription ??
    post.excerpt ??
    post.content.replace(/<[^>]*>/g, "").slice(0, 155);
  const images = await shareImages(post.ogImage, post.featuredImage);

  return {
    title: judul,
    description,
    alternates: {
      canonical: `/artikel/${post.slug}`,
    },
    ...(post.noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: judul,
      description,
      type: "article",
      publishedTime: post.publishedAt ?? undefined,
      modifiedTime: post.updatedAt ?? undefined,
      images,
    },
    twitter: {
      card: images.length ? "summary_large_image" : "summary",
      title: judul,
      description,
      images: images.map((item) => item.url),
    },
  };
}

export default async function ArtikelDetailPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) notFound();
  const terkait = await getRelatedPosts(post.id);
  return (
    <>
      <JsonLd
        data={[
          articleJsonLd(post),
          breadcrumbJsonLd([
            { name: "Beranda", path: "/" },
            { name: "Artikel", path: "/artikel" },
            { name: post.title, path: `/artikel/${post.slug}` },
          ]),
        ]}
      />
      <ArtikelDetailView post={post} relatedPosts={terkait} />
    </>
  );
}

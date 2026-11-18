import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPostBySlug, getRelatedPosts, mediaUrl } from "@/lib/api";
import ArtikelDetailView from "@/components/artikel/ArtikelDetailView";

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
  const gambar = post.ogImage ?? post.featuredImage;

  return {
    title: judul,
    description,
    alternates: {
      canonical: `/artikel/${post.slug}`,
    },
    openGraph: {
      title: judul,
      description,
      type: "article",
      publishedTime: post.publishedAt ?? undefined,
      images: gambar ? [{ url: mediaUrl(gambar, "large") }] : [],
    },
  };
}

export default async function ArtikelDetailPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) notFound();
  const terkait = await getRelatedPosts(post.id);
  return <ArtikelDetailView post={post} relatedPosts={terkait} />;
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPostByPreviewToken, getRelatedPosts } from "@/lib/api";
import ArtikelDetailView from "@/components/artikel/ArtikelDetailView";

type Props = { params: Promise<{ token: string }> };

export const metadata: Metadata = {
  title: "Pratinjau artikel",
  robots: { index: false, follow: false },
};

export default async function PratinjauPage({ params }: Props) {
  const { token } = await params;
  const post = await getPostByPreviewToken(token);

  if (!post) notFound();
  const relatedPosts = await getRelatedPosts(post.id);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001";

  return (
    <ArtikelDetailView
      post={post}
      relatedPosts={relatedPosts}
      preview
      shareUrl={`${siteUrl}/pratinjau/${token}`}
    />
  );
}

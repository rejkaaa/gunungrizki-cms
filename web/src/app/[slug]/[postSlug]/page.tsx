import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ArtikelDetailView from "@/components/artikel/ArtikelDetailView";
import { AWARDS_CATEGORY_SLUG, categoriesOfPost } from "@/lib/article-data";
import {
  getPageBySlug,
  getPostBySlug,
  getRelatedPosts,
} from "@/lib/api";
import { shareImages } from "@/lib/site-settings";

type Props = { params: Promise<{ slug: string; postSlug: string }> };

async function getArticleForPage(slug: string, postSlug: string) {
  const [page, post] = await Promise.all([
    getPageBySlug(slug),
    getPostBySlug(postSlug),
  ]);

  if (!page?.layoutData || !post) return null;

  const feedCategorySlugs = page.layoutData.sections.flatMap((section) =>
    section.blocks
      .filter((block) => block.component === "article-feed")
      .map((block) => {
        const categorySlug = block.props.categorySlug;
        return typeof categorySlug === "string" ? categorySlug.trim().toLowerCase() : "";
      })
      .filter(Boolean),
  );
  const postCategorySlugs = categoriesOfPost(post).map((category) => category.slug.toLowerCase());
  const isAward = postCategorySlugs.includes(AWARDS_CATEGORY_SLUG);
  const appearsInPageFeed = feedCategorySlugs.some((categorySlug) =>
    postCategorySlugs.includes(categorySlug) &&
    (categorySlug === AWARDS_CATEGORY_SLUG || !isAward),
  );

  if (!appearsInPageFeed) return null;
  return { page, post };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, postSlug } = await params;
  const result = await getArticleForPage(slug, postSlug);

  if (!result) return { title: "Artikel tidak ditemukan" };

  const { post } = result;
  const title = post.metaTitle ?? post.title;
  const description =
    post.metaDescription ??
    post.excerpt ??
    post.content.replace(/<[^>]*>/g, "").slice(0, 155);
  const images = await shareImages(post.ogImage, post.featuredImage);

  return {
    title,
    description,
    // Context paths can vary; keep the existing article URL as the single SEO canonical.
    alternates: { canonical: `/artikel/${post.slug}` },
    ...(post.noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title,
      description,
      type: "article",
      publishedTime: post.publishedAt ?? undefined,
      modifiedTime: post.updatedAt ?? undefined,
      images,
    },
    twitter: {
      card: images.length ? "summary_large_image" : "summary",
      title,
      description,
      images: images.map((item) => item.url),
    },
  };
}

export default async function PageArticleDetail({ params }: Props) {
  const { slug, postSlug } = await params;
  const result = await getArticleForPage(slug, postSlug);
  if (!result) notFound();

  const { page, post } = result;
  const relatedPosts = await getRelatedPosts(post.id);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001";

  return (
    <ArtikelDetailView
      post={post}
      relatedPosts={relatedPosts}
      shareUrl={`${siteUrl}/${page.slug}/${post.slug}`}
    />
  );
}

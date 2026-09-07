import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { getPostBySlug, getRelatedPosts, mediaUrl } from "@/lib/api";
import { GaleriArtikel } from "@/components/GaleriArtikel";
import { ShareButtons } from "@/components/ShareButtons";
import { ArticleCard } from "@/components/ArticleCard";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    return { title: "Artikel tidak ditemukan" };
  }

  const description =
    post.excerpt ?? post.content.replace(/<[^>]*>/g, "").slice(0, 155);

  return {
    title: post.title,
    description,
    openGraph: {
      title: post.title,
      description,
      type: "article",
      publishedTime: post.publishedAt ?? undefined,
      images: post.featuredImage
        ? [{ url: mediaUrl(post.featuredImage, "large") }]
        : [],
    },
  };
}

export default async function ArtikelDetailPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) notFound();
  const terkait = await getRelatedPosts(post.id);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001";

  const url = `${siteUrl}/artikel/${post.slug}`;
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <Link href="/artikel" className="text-sm text-sky-700 hover:underline">
        &larr; Semua artikel
      </Link>

      <h1 className="mt-4 text-3xl font-bold leading-tight text-slate-900">
        {post.title}
      </h1>

      <div className="mt-3 flex items-center gap-3 text-sm text-slate-500">
        {post.publishedAt && (
          <time dateTime={post.publishedAt}>
            {new Date(post.publishedAt).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </time>
        )}
        <span>&bull;</span>
        <span>{post.author.name}</span>
      </div>

      {post.featuredImage && (
        <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-lg bg-slate-100">
          <Image
            src={mediaUrl(post.featuredImage, "large")}
            alt={post.featuredImage.alt ?? post.title}
            fill
            sizes="(max-width: 768px) 100vw, 768px"
            priority
            className="object-cover"
          />
        </div>
      )}

      <div
        className="article-body mt-8"
        dangerouslySetInnerHTML={{ __html: post.content }}
      />

      {post.gallery && post.gallery.length > 0 && (
        <GaleriArtikel foto={post.gallery.map((g) => g.media)} />
      )}
      {terkait && terkait.length > 0 && (
        <section className="mt-16 border-t border-slate-200 pt-10">
          <h2 className="mb-6 text-lg font-semibold text-slate-800">
            Artikel lainnya
          </h2>

          <div className="grid gap-6 sm:grid-cols-3">
            {terkait.map((item) => (
              <ArticleCard key={item.id} post={item} />
            ))}
          </div>
        </section>
      )}

      <ShareButtons judul={post.title} url={url} />
    </article>
  );
}

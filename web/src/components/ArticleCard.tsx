import Image from "next/image";
import Link from "next/link";
import { mediaUrl, type Post } from "@/lib/api";

export function ArticleCard({ post }: { post: Post }) {
  return (
    <article className="group overflow-hidden rounded-lg border border-slate-200 transition hover:border-sky-300 hover:shadow-sm">
      <Link href={`/artikel/${post.slug}`}>
        <div className="relative aspect-[16/10] bg-slate-100">
          {post.featuredImage ? (
            <Image
              src={mediaUrl(post.featuredImage, "medium")}
              alt={post.featuredImage.alt ?? post.title}
              fill
              sizes="(max-width: 768px) 100vw, 33vw"
              className="object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-slate-400">
              Tanpa gambar
            </div>
          )}
        </div>

        <div className="p-4">
          {post.category && (
            <span className="mb-1 inline-block rounded bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700">
              {post.category.name}
            </span>
          )}
          {post.publishedAt && (
            <time
              dateTime={post.publishedAt}
              className="text-xs text-slate-500"
            > 
              {new Date(post.publishedAt).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </time>
          )}

          <h3 className="mt-1 line-clamp-2 font-semibold text-slate-800 group-hover:text-sky-700">
            {post.title}
          </h3>

          {post.excerpt && (
            <p className="mt-2 line-clamp-2 text-sm text-slate-600">
              {post.excerpt}
            </p>
          )}
        </div>
      </Link>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "NewsArticle",
            headline: post.title,
            datePublished: post.publishedAt,
            author: { "@type": "Person", name: post.author.name },
            publisher: {
              "@type": "Organization",
              name: "PT BPR Gunung Rizki Pusaka Utama",
            },
            image: post.featuredImage
              ? [mediaUrl(post.featuredImage, "large")]
              : [],
          }),
        }}
      />
    </article>
  );
}

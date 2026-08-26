import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import { getPostByPreviewToken, mediaUrl } from "@/lib/api";

type Props = { params: Promise<{ token: string }> };

export const metadata: Metadata = {
  title: "Pratinjau artikel",
  robots: { index: false, follow: false },
};

export default async function PratinjauPage({ params }: Props) {
  const { token } = await params;
  const post = await getPostByPreviewToken(token);

  if (!post) notFound();

  return (
    <>
      <div className="bg-amber-500 px-4 py-2 text-center text-sm font-medium text-white">
        Pratinjau &mdash; artikel ini belum diterbitkan
      </div>

      <article className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-3xl font-bold leading-tight text-slate-900">
          {post.title}
        </h1>

        <div className="mt-3 flex items-center gap-3 text-sm text-slate-500">
          <span>{post.author.name}</span>
          {post.category && (
            <>
              <span>&bull;</span>
              <span>{post.category.name}</span>
            </>
          )}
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
          <section className="mt-12">
            <h2 className="mb-4 text-lg font-semibold text-slate-800">
              Dokumentasi
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {post.gallery.map(({ media }) => (
                <div
                  key={media.id}
                  className="relative aspect-square overflow-hidden rounded-md bg-slate-100"
                >
                  <Image
                    src={mediaUrl(media, "medium")}
                    alt={media.alt ?? ""}
                    fill
                    sizes="(max-width: 640px) 50vw, 250px"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          </section>
        )}
      </article>
    </>
  );
}

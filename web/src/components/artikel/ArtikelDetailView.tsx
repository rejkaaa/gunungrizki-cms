import Image from "next/image";
import Link from "next/link";
import { GaleriArtikel } from "@/components/artikel/GaleriArtikel";
import { ShareButtons } from "@/components/artikel/ShareButtons";
import ArtikelCard from "@/components/artikel/ArtikelCard";
import { ReadProgress, TocNav } from "@/components/artikel/ArtikelReader";
import s from "@/components/artikel/ArtikelDetail.module.css";
import { withHeadingIds } from "@/lib/artikel-toc";
import { AWARDS_CATEGORY_SLUG } from "@/lib/article-data";
import { mediaUrl, type Post } from "@/lib/api";

type Props = {
  post: Post;
  relatedPosts?: Post[] | null;
  preview?: boolean;
  shareUrl?: string;
};

export default function ArtikelDetailView({ post, relatedPosts, preview = false, shareUrl }: Props) {
  const { html, headings } = withHeadingIds(post.content);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001";
  const url = shareUrl ?? `${siteUrl}/artikel/${post.slug}`;

  return (
    <>
      {preview && (
        <div className={s.previewNotice} role="status">
          Pratinjau — artikel ini belum diterbitkan
        </div>
      )}

      <article>
        <ReadProgress targetId="isi-artikel" />

        <header className={`${s.band} ${post.featuredImage ? "" : s.noCover}`}>
          <div className={s.bi}>
            <Link href="/artikel" className={s.back}>
              ← Semua artikel
            </Link>
            <h1>{post.title}</h1>
          </div>
        </header>

        <div className={s.rest}>
          <div className={s.in}>
            {post.featuredImage && (
              <div className={s.cover}>
                <Image
                  src={mediaUrl(post.featuredImage, "large")}
                  alt={post.featuredImage.alt ?? post.title}
                  fill
                  sizes="(max-width: 1250px) 100vw, 1250px"
                  priority
                  className={s.coverImg}
                  style={{
                    objectPosition: `${post.featuredImageFocalX ?? 50}% ${post.featuredImageFocalY ?? 50}%`,
                  }}
                />
              </div>
            )}

            <div className={s.grid}>
              <aside className={s.side}>
                <div className={s.meta}>
                  {post.category ? (
                    <Link
                      href={
                        post.category.slug === AWARDS_CATEGORY_SLUG
                          ? "/penghargaan"
                          : `/artikel/kategori/${post.category.slug}`
                      }
                      className={s.pill}
                    >
                      {post.category.name}
                    </Link>
                  ) : null}
                  {post.publishedAt && (
                    <time dateTime={post.publishedAt}>
                      {new Date(post.publishedAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </time>
                  )}
                  <span>{post.author.name}</span>
                </div>
                <TocNav headings={headings} />
              </aside>

              <div className={s.main}>
                <div
                  id="isi-artikel"
                  className={`article-body ${s.body}`}
                  dangerouslySetInnerHTML={{ __html: html }}
                />

                {post.gallery && post.gallery.length > 0 && (
                  <GaleriArtikel foto={post.gallery.map((item) => item.media)} />
                )}

                <ShareButtons judul={post.title} url={url} />
              </div>
            </div>

            {relatedPosts && relatedPosts.length > 0 && (
              <section className={s.rel} aria-labelledby="artikel-lainnya">
                <h2 id="artikel-lainnya">Artikel lainnya</h2>
                <div className={s.rg}>
                  {relatedPosts.map((item, index) => (
                    <ArtikelCard key={item.id} post={item} index={index} />
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </article>
    </>
  );
}

import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { getPostBySlug, getRelatedPosts, mediaUrl } from "@/lib/api";
import { GaleriArtikel } from "@/components/GaleriArtikel";
import { ShareButtons } from "@/components/ShareButtons";
import ContourArt from "@/components/home/ContourArt";
import ArtikelCard from "@/components/artikel/ArtikelCard";
import { ReadProgress, TocNav } from "@/components/artikel/ArtikelReader";
import s from "@/components/artikel/ArtikelDetail.module.css";
import { PALETTES } from "@/lib/home-data";
import { withHeadingIds } from "@/lib/artikel-toc";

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

const hash = (t: string) =>
  [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export default async function ArtikelDetailPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) notFound();
  const terkait = await getRelatedPosts(post.id);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3001";
  const url = `${siteUrl}/artikel/${post.slug}`;

  const { html, headings } = withHeadingIds(post.content);
  const pal = PALETTES[hash(post.slug) % PALETTES.length];
  const vars = {
    "--rz-bg1": pal.bg,
    "--rz-ln": pal.line,
    "--rz-hl": pal.hl,
  } as CSSProperties;

  return (
    <article>
      <ReadProgress targetId="isi-artikel" />

      <header
        className={`${s.band} ${post.featuredImage ? "" : s.noCover}`}
        style={vars}
      >
        <ContourArt
          className={s.art}
          viewBox="0 0 1600 700"
          align="xMaxYMid slice"
          cx={1250}
          cy={360}
          count={26}
          step={34}
          r0={30}
          phase={(hash(post.slug) % 50) / 10}
          sx={1.25}
          highlight={[9, 17]}
        />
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
              />
            </div>
          )}

          <div className={s.grid}>
            <aside className={s.side}>
              <div className={s.meta}>
                {post.category ? (
                  <Link
                    href={`/artikel/kategori/${post.category.slug}`}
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
                <GaleriArtikel foto={post.gallery.map((g) => g.media)} />
              )}

              <ShareButtons judul={post.title} url={url} />
            </div>
          </div>

          {terkait && terkait.length > 0 && (
            <section className={s.rel} aria-labelledby="artikel-lainnya">
              <h2 id="artikel-lainnya">Artikel lainnya</h2>
              <div className={s.rg}>
                {terkait.map((item, i) => (
                  <ArtikelCard key={item.id} post={item} index={i} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </article>
  );
}

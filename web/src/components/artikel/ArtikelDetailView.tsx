import Image from "next/image";
import Link from "next/link";
import { GaleriArtikel } from "@/components/artikel/GaleriArtikel";
import { ShareButtons } from "@/components/artikel/ShareButtons";
import ArtikelCard from "@/components/artikel/ArtikelCard";
import { ReadProgress, TocNav } from "@/components/artikel/ArtikelReader";
import s from "@/components/artikel/ArtikelDetail.module.css";
import { withHeadingIds } from "@/lib/artikel-toc";
import { AWARDS_CATEGORY_SLUG, categoriesOfPost } from "@/lib/article-data";
import { mediaUrl, pagePdfAssetUrl, type Post } from "@/lib/api";

type Props = {
  post: Post;
  relatedPosts?: Post[] | null;
  preview?: boolean;
  shareUrl?: string;
};

/** Gambar utama dianggap portrait bila tingginya lebih dari 5% di atas lebarnya. */
function isPortrait(media: Post["featuredImage"]) {
  return Boolean(media?.width && media.height && media.height > media.width * 1.05);
}

function escapeHtmlAttribute(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

function renderArticlePdfEmbeds(html: string) {
  const pdfParagraph = /<p>\s*(<a\b[^>]*>[\s\S]*?<\/a>)\s*<\/p>/gi;

  return html.replace(pdfParagraph, (paragraph, anchor: string) => {
    const match = /\bhref\s*=\s*(["'])\/page-assets\/pdf\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\/preview(?:\?orientation=(portrait|landscape))?\1/i.exec(anchor);
    if (!match) return paragraph;

    const assetId = match[2];
    const orientation = match[3] === "landscape" ? "landscape" : "portrait";
    const previewUrl = escapeHtmlAttribute(pagePdfAssetUrl(assetId, "preview"));

    return [
      `<figure class="article-pdf-embed article-pdf-embed--${orientation}">`,
      `<iframe class="article-pdf-frame" src="${previewUrl}" title="Pratinjau dokumen PDF" loading="lazy"></iframe>`,
      '</figure>',
    ].join("");
  });
}

export default function ArtikelDetailView({
  post,
  relatedPosts,
  preview = false,
  shareUrl,
}: Props) {
  const { html: contentHtml, headings } = withHeadingIds(post.content);
  const embeddedPdfHtml = renderArticlePdfEmbeds(contentHtml);
  const html = embeddedPdfHtml.replace(
    /href=(["'])\/page-assets\/pdf\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\/(preview|download)(?:\?orientation=(?:portrait|landscape))?\1/gi,
    (_match, _quote: string, assetId: string, action: "preview" | "download") => {
      const url = pagePdfAssetUrl(assetId, action).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
      return `href="${url}"`;
    },
  );
  const categories = categoriesOfPost(post);
  const isSpecialAward = categories.some((category) => category.slug === AWARDS_CATEGORY_SLUG);
  const portrait = isPortrait(post.featuredImage);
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
            <h1>{post.title}</h1>
          </div>
        </header>

        <div className={s.rest}>
          <div className={s.in}>
            {post.featuredImage && !portrait && (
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

            <div className={portrait ? `${s.grid} ${s.gridPortrait}` : s.grid}>
              <aside className={portrait ? `${s.side} ${s.sidePortrait}` : s.side}>
                {portrait && post.featuredImage && (
                  <Image
                    src={mediaUrl(post.featuredImage, "large")}
                    alt={post.featuredImage.alt ?? post.title}
                    width={post.featuredImage.width ?? 0}
                    height={post.featuredImage.height ?? 0}
                    sizes="(max-width: 860px) 90vw, 18rem"
                    priority
                    className={s.posterImg}
                  />
                )}
                <div className={s.meta}>
                  {categories.map((category) => {
                    const href = category.slug === AWARDS_CATEGORY_SLUG
                      ? "/penghargaan"
                      : `/artikel/kategori/${category.slug}`;
                    return isSpecialAward && category.slug !== AWARDS_CATEGORY_SLUG ? (
                      <span key={category.id} className={s.pill}>{category.name}</span>
                    ) : (
                      <Link key={category.id} href={href} className={s.pill}>{category.name}</Link>
                    );
                  })}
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

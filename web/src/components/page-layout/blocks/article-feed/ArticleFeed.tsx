import type { Media, Paginated, Post } from "../../../../lib/api";
import { ChevronLeft, ChevronRight } from "lucide-react";
import card from "../../../artikel/Arsip.module.css";
import { STATUS_TEXT } from "../../../../lib/arsip";
import { ArticleFeedCard } from "./ArticleFeedCard";
import s from "./ArticleFeed.module.css";

export type ArticleFeedResult = Paginated<Post> | null | undefined;
export type ArticleFeedMediaUrl = (
  media: Pick<Media, "storedName">,
  size?: "thumb" | "medium" | "large",
) => string;

function Pagination({
  page,
  totalPages,
  basePath,
  preview = false,
}: {
  page: number;
  totalPages: number;
  basePath: string;
  preview?: boolean;
}) {
  if (totalPages <= 1) return null;
  const first = Math.max(1, Math.min(page - 2, totalPages - 4));
  const last = Math.min(totalPages, Math.max(5, page + 2));
  const pages = Array.from({ length: last - first + 1 }, (_, index) => first + index);
  const href = (target: number) =>
    target === 1 ? basePath : `${basePath}?page=${target}`;

  return (
    <nav className={card.pg} aria-label="Halaman artikel">
      {page > 1 ? (
        preview ? (
          <span className={`${card.pgBtn} ${card.pgOff}`} aria-hidden="true">
            <ChevronLeft size={18} />
          </span>
        ) : (
          <a href={href(page - 1)} className={card.pgBtn} aria-label="Halaman sebelumnya" rel="prev">
            <ChevronLeft size={18} aria-hidden="true" />
          </a>
        )
      ) : (
        <span className={`${card.pgBtn} ${card.pgOff}`} aria-hidden="true">
          <ChevronLeft size={18} />
        </span>
      )}
      {pages.map((number) =>
        number === page ? (
          <span key={number} className={`${card.pgBtn} ${card.pgOn}`} aria-current="page">{number}</span>
        ) : preview ? (
          <span key={number} className={card.pgBtn} aria-disabled="true">{number}</span>
        ) : (
          <a href={href(number)} className={card.pgBtn} key={number}>{number}</a>
        ),
      )}
      {page < totalPages ? (
        preview ? (
          <span className={`${card.pgBtn} ${card.pgOff}`} aria-hidden="true">
            <ChevronRight size={18} />
          </span>
        ) : (
          <a href={href(page + 1)} className={card.pgBtn} aria-label="Halaman berikutnya" rel="next">
            <ChevronRight size={18} aria-hidden="true" />
          </a>
        )
      ) : (
        <span className={`${card.pgBtn} ${card.pgOff}`} aria-hidden="true">
          <ChevronRight size={18} />
        </span>
      )}
    </nav>
  );
}

export function ArticleFeed({
  categorySlug,
  title,
  description,
  result,
  basePath,
  mediaUrl,
  preview = false,
}: {
  categorySlug: string;
  title: string;
  description: string;
  result: ArticleFeedResult;
  basePath: string;
  mediaUrl: ArticleFeedMediaUrl;
  preview?: boolean;
}) {
  if (!categorySlug) {
    return <p className={s.status}>Pilih kategori artikel di pengaturan blok.</p>;
  }

  return (
    <div className={`${card.in} ${s.feed}`}>
      {(title.trim() || description.trim()) && (
        <header className={s.feedHeader}>
          <div className={s.feedHeading}>
            {title.trim() ? <h2>{title}</h2> : null}
          </div>
          {description.trim() ? <p className={s.description}>{description}</p> : null}
        </header>
      )}

      {result === undefined ? (
        <p className={s.status} role="status">Memuat artikel terbaru…</p>
      ) : result === null ? (
        <p className={s.status} role="alert">{STATUS_TEXT.error}</p>
      ) : result.data.length === 0 ? (
        <p className={s.status} role="status">
          {result.meta.total > 0
            ? "Tidak ada artikel pada halaman ini."
            : STATUS_TEXT.emptyCategory}
        </p>
      ) : (
        <>
          <div className={`${card.grid} ${s.articleGrid}`}>
            {result.data.map((post, index) => {
              const gallery = post.gallery ?? [];
              const sourceImages = gallery.length > 0
                ? gallery.map((item) => item.media)
                : post.featuredImage
                  ? [post.featuredImage]
                  : [];
              const usesFeaturedImage = gallery.length === 0 && Boolean(post.featuredImage);
              const images = sourceImages.map((media) => ({
                src: mediaUrl(media, "medium"),
                alt: media.alt ?? post.title,
                objectPosition: usesFeaturedImage
                  ? `${post.featuredImageFocalX ?? 50}% ${post.featuredImageFocalY ?? 50}%`
                  : undefined,
              }));

              return (
                <ArticleFeedCard
                  key={post.id}
                  title={post.title}
                  slug={post.slug}
                  categoryName={post.categories?.map((category) => category.name).join(", ") || post.category?.name}
                  publishedAt={post.publishedAt}
                  images={images}
                  index={index}
                  hrefBasePath={basePath}
                  preview={preview}
                />
              );
            })}
          </div>
          <Pagination
            page={result.meta.page}
            totalPages={result.meta.totalPages}
            basePath={basePath}
            preview={preview}
          />
        </>
      )}
    </div>
  );
}

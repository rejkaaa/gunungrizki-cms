import type { Media, Paginated, Post } from "../../lib/api";
import ArticleArt from "../illustrations/ArticleArt";
import s from "./ArticleFeed.module.css";

export type ArticleFeedResult = Paginated<Post> | null | undefined;
export type ArticleFeedMediaUrl = (
  media: Pick<Media, "storedName">,
  size?: "thumb" | "medium" | "large",
) => string;

function formatDate(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function ArticleCard({
  post,
  index,
  lead = false,
  mediaUrl,
}: {
  post: Post;
  index: number;
  lead?: boolean;
  mediaUrl: ArticleFeedMediaUrl;
}) {
  const media = post.gallery?.[0]?.media ?? post.featuredImage;
  const usesFeaturedImage = (post.gallery?.length ?? 0) === 0 && Boolean(post.featuredImage);
  const date = formatDate(post.publishedAt);

  return (
    <article className={`${s.card} ${lead ? s.lead : ""}`}>
      <a
        className={s.media}
        href={`/artikel/${post.slug}`}
        aria-label={`Baca artikel: ${post.title}`}
      >
        {media ? (
          <img
            src={mediaUrl(media, lead ? "large" : "medium")}
            alt={media.alt ?? ""}
            loading={index === 0 ? "eager" : "lazy"}
            style={usesFeaturedImage ? {
              objectPosition: `${post.featuredImageFocalX ?? 50}% ${post.featuredImageFocalY ?? 50}%`,
            } : undefined}
          />
        ) : (
          <ArticleArt
            index={index}
            uid={`${post.slug.replace(/[^a-z0-9]/gi, "") || "artikel"}-${index}`}
          />
        )}
      </a>
      <div className={s.cardBody}>
        <div className={s.meta}>
          {post.category?.name ? <span>{post.category.name}</span> : null}
          {date ? <time dateTime={post.publishedAt ?? undefined}>{date}</time> : null}
        </div>
        <h3>
          <a href={`/artikel/${post.slug}`}>{post.title}</a>
        </h3>
        {lead && post.excerpt ? <p>{post.excerpt}</p> : null}
      </div>
    </article>
  );
}

function Pagination({
  page,
  totalPages,
  basePath,
}: {
  page: number;
  totalPages: number;
  basePath: string;
}) {
  if (totalPages <= 1) return null;
  const first = Math.max(1, Math.min(page - 2, totalPages - 4));
  const last = Math.min(totalPages, Math.max(5, page + 2));
  const pages = Array.from({ length: last - first + 1 }, (_, index) => first + index);
  const href = (target: number) =>
    target === 1 ? basePath : `${basePath}?page=${target}`;

  return (
    <nav className={s.pagination} aria-label="Halaman artikel">
      {page > 1 ? (
        <a href={href(page - 1)}>Sebelumnya</a>
      ) : (
        <span aria-disabled="true">Sebelumnya</span>
      )}
      <div className={s.pageNumbers}>
        {pages.map((number) =>
          number === page ? (
            <span key={number} aria-current="page">{number}</span>
          ) : (
            <a href={href(number)} key={number}>{number}</a>
          ),
        )}
      </div>
      {page < totalPages ? (
        <a href={href(page + 1)}>Berikutnya</a>
      ) : (
        <span aria-disabled="true">Berikutnya</span>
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
}: {
  categorySlug: string;
  title: string;
  description: string;
  result: ArticleFeedResult;
  basePath: string;
  mediaUrl: ArticleFeedMediaUrl;
}) {
  if (!categorySlug) {
    return <p className={s.status}>Pilih kategori artikel di pengaturan blok.</p>;
  }

  return (
    <div className={s.feed}>
      {title.trim() ? <h2 className={s.title}>{title}</h2> : null}
      {description.trim() ? <p className={s.description}>{description}</p> : null}

      {result === undefined ? (
        <p className={s.status} role="status">Memuat artikel terbaru…</p>
      ) : result === null ? (
        <p className={s.status} role="alert">Artikel belum dapat dimuat saat ini.</p>
      ) : result.data.length === 0 ? (
        <p className={s.status} role="status">
          {result.meta.total > 0
            ? "Tidak ada artikel pada halaman ini."
            : "Belum ada artikel yang diterbitkan."}
        </p>
      ) : (
        <>
          <p className={s.count} role="status">
            {result.meta.total} artikel
          </p>
          {result.meta.page === 1 ? (
            <div
              className={`${s.bento} ${result.data.length === 1 ? s.one : result.data.length === 2 ? s.few : ""}`}
            >
              {result.data.map((post, index) => (
                <ArticleCard
                  key={post.id}
                  post={post}
                  index={index}
                  lead={index === 0}
                  mediaUrl={mediaUrl}
                />
              ))}
            </div>
          ) : (
            <div className={s.list}>
              {result.data.map((post, index) => (
                <ArticleCard
                  key={post.id}
                  post={post}
                  index={index}
                  mediaUrl={mediaUrl}
                />
              ))}
            </div>
          )}
          <Pagination
            page={result.meta.page}
            totalPages={result.meta.totalPages}
            basePath={basePath}
          />
        </>
      )}
    </div>
  );
}

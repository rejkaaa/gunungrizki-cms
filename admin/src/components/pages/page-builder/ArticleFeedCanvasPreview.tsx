import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Post } from "@/features/posts/usePosts";
import type { PageBlockProps } from "@/features/pages/page-layout";

type FeedResponse = {
  data: Post[];
  meta: { total: number; page: number; totalPages: number };
};

function formatDate(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date);
}

export function ArticleFeedCanvasPreview({
  props,
}: {
  props: PageBlockProps;
}) {
  const categorySlug =
    typeof props.categorySlug === "string" ? props.categorySlug : "";
  const feed = useQuery({
    queryKey: ["page-builder-article-feed", categorySlug],
    enabled: Boolean(categorySlug),
    staleTime: 60_000,
    queryFn: async () => {
      const response = await api.get<FeedResponse>("/posts/search", {
        params: { kategori: categorySlug, firstPageSize: 4 },
      });
      return response.data;
    },
  });
  const title = typeof props.title === "string" ? props.title : "Artikel terbaru";

  return (
    <div className="page-builder-article-feed-preview" aria-label="Pratinjau daftar artikel">
      <header>
        <small>{categorySlug || "Pilih kategori artikel"}</small>
        <strong>{title || "Artikel terbaru"}</strong>
      </header>
      {!categorySlug ? (
        <p>Pilih kategori di panel pengaturan untuk menampilkan artikel terbit.</p>
      ) : feed.isPending ? (
        <p role="status">Memuat artikel terbaru…</p>
      ) : feed.isError ? (
        <p role="alert">Artikel tidak dapat dimuat.</p>
      ) : feed.data.data.length === 0 ? (
        <p role="status">Belum ada artikel terbit di kategori ini.</p>
      ) : (
        <>
          <span className="page-builder-article-feed-count">
            {feed.data.meta.total} artikel · pratinjau baca-saja
          </span>
          <ul>
            {feed.data.data.slice(0, 4).map((post) => (
              <li key={post.id}>
                <strong>{post.title}</strong>
                <span>
                  {[post.category?.name, formatDate(post.publishedAt)]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

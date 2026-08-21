import type { Metadata } from "next";
import Link from "next/link";
import { ArticleCard } from "@/components/ArticleCard";
import { getPublishedPosts, getCategories } from "@/lib/api";

export const metadata: Metadata = {
  title: "Artikel",
  description:
    "Kegiatan, informasi, dan tips finansial dari BPR Gunung Rizki Pusaka Utama.",
};

export default async function ArtikelPage({
  searchParams,
}: {
  searchParams: Promise<{ kategori?: string }>;
}) {
  const { kategori } = await searchParams;

  const [posts, categories] = await Promise.all([
    getPublishedPosts(kategori),
    getCategories(),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-2xl font-bold text-slate-800">Artikel</h1>
      <p className="mt-2 text-slate-600">
        Kegiatan, informasi, dan tips finansial dari kami.
      </p>

      <nav className="mt-6 flex flex-wrap gap-2">
        <Link
          href="/artikel"
          className={`rounded-full px-4 py-1.5 text-sm ${
            !kategori
              ? "bg-sky-700 text-white"
              : "border border-slate-300 text-slate-600 hover:border-sky-300"
          }`}
        >
          Semua
        </Link>

        {categories?.map((c) => (
          <Link
            key={c.id}
            href={`/artikel?kategori=${c.slug}`}
            className={`rounded-full px-4 py-1.5 text-sm ${
              kategori === c.slug
                ? "bg-sky-700 text-white"
                : "border border-slate-300 text-slate-600 hover:border-sky-300"
            }`}
          >
            {c.name}
          </Link>
        ))}
      </nav>

      {!posts || posts.length === 0 ? (
        <p className="mt-12 rounded-lg border border-dashed border-slate-300 p-12 text-center text-slate-500">
          {kategori
            ? "Belum ada artikel di kategori ini."
            : "Belum ada artikel yang diterbitkan."}
        </p>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <ArticleCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}

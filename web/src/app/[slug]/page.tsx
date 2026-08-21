import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { getPageBySlug, getPublishedPages, mediaUrl } from "@/lib/api";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const pages = await getPublishedPages();

  if (!pages) return [];

  return pages.flatMap((p) => [
    { slug: p.slug },
    ...(p.children ?? []).map((c) => ({ slug: c.slug })),
  ]);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPageBySlug(slug);

  if (!page) return { title: "Halaman tidak ditemukan" };

  return {
    title: page.metaTitle ?? page.title,
    description:
      page.metaDescription ??
      page.content.replace(/<[^>]*>/g, "").slice(0, 155),
  };
}

export default async function HalamanStatis({ params }: Props) {
  const { slug } = await params;
  const page = await getPageBySlug(slug);

  if (!page) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <nav className="text-sm text-slate-500">
        <Link href="/" className="hover:text-sky-700">
          Beranda
        </Link>
        {page.parent && (
          <>
            <span className="mx-2">/</span>
            <Link href={`/${page.parent.slug}`} className="hover:text-sky-700">
              {page.parent.title}
            </Link>
          </>
        )}
        <span className="mx-2">/</span>
        <span className="text-slate-700">{page.title}</span>
      </nav>

      <h1 className="mt-4 text-3xl font-bold text-slate-900">{page.title}</h1>

      {page.featuredImage && (
        <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-lg bg-slate-100">
          <Image
            src={mediaUrl(page.featuredImage, "large")}
            alt={page.featuredImage.alt ?? page.title}
            fill
            sizes="(max-width: 768px) 100vw, 896px"
            priority
            className="object-cover"
          />
        </div>
      )}

      <div
        className="article-body mt-8"
        dangerouslySetInnerHTML={{ __html: page.content }}
      />

      {page.children.length > 0 && (
        <nav className="mt-12 border-t border-slate-200 pt-8">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Selengkapnya
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {page.children.map((anak) => (
              <li key={anak.id}>
                <Link
                  href={`/${anak.slug}`}
                  className="block rounded-lg border border-slate-200 px-4 py-3 text-slate-700 transition hover:border-sky-300 hover:text-sky-700"
                >
                  {anak.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}

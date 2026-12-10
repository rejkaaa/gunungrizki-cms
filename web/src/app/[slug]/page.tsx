import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  getPageBySlug,
  getPostBySlug,
  getPublishedPages,
  mediaUrl,
  pagePdfAssetUrl,
  searchPosts,
} from "@/lib/api";
import { PageLayoutRenderer } from "@/components/page-layout/PageLayoutRenderer";
import { PublicCanvasScale } from "@/components/page-layout/PublicCanvasScale";
import type { HydratedPageLayoutData } from "@/lib/page-layout";
import { toPage } from "@/lib/arsip";
import { shareImages } from "@/lib/site-settings";
import { ARTICLE_FEED_PAGE_SIZE } from "@/components/page-layout/blocks/article-feed/constants";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
};

function plainText(value: string) {
  return value
    .replace(/<br\s*\/?\s*>/gi, " ")
    .replace(/<\/(p|h[1-6]|li|blockquote)>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function layoutDescription(layout: HydratedPageLayoutData | null) {
  if (!layout) return "";
  return layout.sections
    .flatMap((section) =>
      section.blocks.map((block) => {
        const props = block.props;
        const text = [props.text, props.html, props.description, props.label]
          .filter((value): value is string => typeof value === "string")
          .map(plainText)
          .join(" ");
        return text;
      }),
    )
    .filter(Boolean)
    .join(" ")
    .slice(0, 155);
}

export async function generateStaticParams() {
  const pages = await getPublishedPages();

  if (!pages) return [];

  return pages.flatMap((p) => [
    ...(p.slug ? [{ slug: p.slug }] : []),
    ...(p.children ?? []).flatMap((child) =>
      child.slug ? [{ slug: child.slug }] : [],
    ),
  ]);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPageBySlug(slug);

  if (!page) return { title: "Halaman tidak ditemukan" };

  const title = page.metaTitle ?? page.title;
  const description = page.metaDescription ??
    (page.layoutData
      ? layoutDescription(page.layoutData) || plainText(page.content).slice(0, 155) || page.title
      : plainText(page.content).slice(0, 155));
  const images = await shareImages(page.ogImage, page.featuredImage);

  return {
    title,
    description,
    openGraph: { title, description, images },
    twitter: {
      card: images.length ? "summary_large_image" : "summary",
      title,
      description,
      images: images.map((image) => image.url),
    },
    alternates: { canonical: `/${page.slug}` },
    ...(page.noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function HalamanStatis({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const page = await getPageBySlug(slug);

  if (!page) {
    // Alamat artikel lama WordPress ada di akar domain (/slug-artikel/). Bila slug itu
    // adalah artikel, alihkan permanen ke alamat baru agar tautan lama tetap bekerja.
    const artikel = await getPostBySlug(slug);
    if (artikel) permanentRedirect(`/artikel/${artikel.slug}`);
    notFound();
  }

  const children = page.children ?? [];
  const articleFeedPage = toPage(query.page);
  const articleFeedSlugs = Array.from(
    new Set(
      page.layoutData?.sections.flatMap((section) =>
        section.blocks
          .filter((block) => block.component === "article-feed")
          .map((block) =>
            typeof block.props.categorySlug === "string"
              ? block.props.categorySlug.trim()
              : "",
          )
          .filter(Boolean),
      ) ?? [],
    ),
  );
  const articleFeeds = Object.fromEntries(
    await Promise.all(
      articleFeedSlugs.map(async (categorySlug) => [
        categorySlug,
        await searchPosts({
          kategori: categorySlug,
          page: articleFeedPage,
          limit: ARTICLE_FEED_PAGE_SIZE,
          firstPageSize: ARTICLE_FEED_PAGE_SIZE,
        }),
      ] as const),
    ),
  );

  return (
    <div
      className={`static-page-shell py-14 sm:py-16 ${page.layoutData ? "static-page-shell-layout" : "max-w-4xl"}`}
    >
      {!page.layoutData && (
        <>
          <nav className="text-xs text-kabut">
            <Link href="/" className="hover:text-navy">
              Beranda
            </Link>
            <span className="mx-2">/</span>
            <span className="text-basalt">{page.title}</span>
          </nav>

          <h1 className="mt-6 font-serif text-4xl font-medium tracking-[-0.04em] text-basalt sm:text-6xl">
            {page.title}
          </h1>
        </>
      )}

      {!page.layoutData && page.featuredImage && (
        <div className="relative mt-10 aspect-[16/9] overflow-hidden bg-[#dce1de]">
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

      {page.layoutData ? (
        <PublicCanvasScale>
          <PageLayoutRenderer
            layout={page.layoutData}
            mediaUrl={mediaUrl}
            pdfAssetUrl={pagePdfAssetUrl}
            scaleToFit
            articleFeeds={articleFeeds}
            articleFeedBasePath={`/${slug}`}
          />
        </PublicCanvasScale>
      ) : (
        <div className="mt-10 border-y border-[#d6dcd8] py-8 sm:py-10">
          <div className="article-body" dangerouslySetInnerHTML={{ __html: page.content }} />
        </div>
      )}

      {children.length > 0 && (
        <nav className="mt-12 border-t border-[#d6dcd8] pt-8">
          <h2 className="mb-4 text-xs font-semibold text-kabut">
            Selengkapnya
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {children.map((anak) => (
              <li key={anak.id}>
                <Link
                  href={`/${anak.slug}`}
                  className="block border-b border-[#d6dcd8] px-2 py-4 text-basalt transition-colors hover:border-oranye-tombol hover:text-oranye-tombol"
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

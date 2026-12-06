import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import ContourArt from "@/components/illustrations/ContourArt";
import TopographicLines from "@/components/illustrations/TopographicLines";
import {
  getProductCategories,
  getProductCategoryBySlug,
  getPublishedProducts,
  mediaUrl,
  type Product,
  type ProductCategory,
  type ProductCategoryWithCount,
} from "@/lib/api";
import { PALETTES } from "@/lib/home-data";
import { CATEGORY_BY_SPECIAL_TYPE, EFORM_URL, LPS_RATE_URL } from "@/lib/produk-kategori";
import ProductBrowser, { type ProductView } from "@/components/products/ProductBrowser";
import productStyles from "@/components/products/Produk.module.css";
import s from "./DynamicProductCategoryPage.module.css";

type Props = {
  slug: string;
  categoryData?: ProductCategoryWithCount | null;
};

const toView = (product: Product): ProductView => ({
  id: product.id,
  slug: product.slug,
  name: product.name,
  summary: product.summary,
  image: product.featuredImage
    ? { src: mediaUrl(product.featuredImage, "medium"), alt: product.featuredImage.alt ?? product.name }
    : null,
  interestRate: product.interestRate,
  interestNote: product.interestNote,
  minimumAmount: product.minimumAmount,
  adminFee: product.adminFee,
  tenorMin: product.tenorMonthsMin,
  tenorMax: product.tenorMonthsMax,
  amountMax: product.amountMax ?? null,
  rateUnit: product.rateUnit ?? null,
  rateKind: product.rateKind ?? null,
  rates: (product.rates ?? []).map((r) => ({ fromValue: r.fromValue, toValue: r.toValue, rate: r.rate })),
  specs: (product.specs ?? []).map((item) => ({ label: item.label, value: item.value })),
  benefits: [...(product.benefits ?? [])].sort((a, b) => a.order - b.order).map((item) => item.text),
  requirements: [...(product.requirements ?? [])].sort((a, b) => a.order - b.order).map((item) => item.text),
});

export function categoryTheme(category: ProductCategory) {
  if (category.specialType) {
    const config = CATEGORY_BY_SPECIAL_TYPE[category.specialType];
    return { palette: config.palette, phase: config.phase };
  }
  const index = Math.abs(category.order) % PALETTES.length;
  return { palette: PALETTES[index], phase: 0.9 + index * 1.7 };
}

function CategoryLinks({
  category,
  links,
}: {
  category: ProductCategoryWithCount;
  links: { slug: string; name: string }[] | ProductCategory[];
}) {
  return (
    <nav className={productStyles["c-pills"]} aria-label="Kategori produk">
      {links.map((item) => (
        <Link
          key={item.slug}
          className={productStyles["c-pill"]}
          href={"/produk/" + item.slug}
          aria-current={item.slug === category.slug ? "page" : undefined}
        >
          {item.name}
        </Link>
      ))}
    </nav>
  );
}

function Breadcrumb({ name }: { name: string }) {
  return (
    <nav className={productStyles.bcrumb} aria-label="Breadcrumb">
      <Link href="/">Beranda</Link>
      <span aria-hidden="true">/</span>
      <span>Produk</span>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{name}</span>
    </nav>
  );
}

export default async function DynamicProductCategoryPage({ slug, categoryData }: Props) {
  const categoryRequest = categoryData === undefined
    ? getProductCategoryBySlug(slug)
    : Promise.resolve(categoryData);
  const [category, groupedProducts, categories] = await Promise.all([
    categoryRequest,
    getPublishedProducts(),
    getProductCategories(),
  ]);
  if (!category) notFound();

  const products = groupedProducts?.[category.slug] ?? [];
  const special = category.specialType ? CATEGORY_BY_SPECIAL_TYPE[category.specialType] : null;
  const theme = categoryTheme(category);
  const vars = {
    "--rz-bg1": theme.palette.bg,
    "--rz-ln": theme.palette.line,
    "--rz-hl": theme.palette.hl,
    "--cc": theme.palette.hl,
  } as CSSProperties;
  const links = categories?.length
    ? categories
    : [{ slug: category.slug, name: category.name }];

  if (!special) {
    return (
      <div className={`${productStyles.page} ${s.genericPage}`} style={vars}>
        <section className={`${productStyles["c-hero"]} ${productStyles.sm} ${s.genericHero}`} aria-labelledby="product-category-heading">
          <ContourArt
            className={productStyles.art}
            viewBox="0 0 1600 900"
            align="xMaxYMid slice"
            cx={1300}
            cy={430}
            count={28}
            step={34}
            r0={40}
            phase={theme.phase}
            sx={1.25}
            highlight={[9, 17]}
          />
          <div className={`${productStyles.in} ${productStyles["c-ht"]}`}>
            <Breadcrumb name={category.name} />
            <h1 id="product-category-heading">{category.name}</h1>
            <p className={productStyles.ds}>
              {category.description || "Lihat produk yang tersedia dalam kategori ini."}
            </p>
            {groupedProducts !== null ? <p className={productStyles.count}>{products.length} produk tersedia</p> : null}
            <CategoryLinks category={category} links={links} />
          </div>
        </section>

        <div className={`${productStyles.sheet} ${productStyles.cs}`}>
          <div className={productStyles.in}>
            <section className={s.catalog} id="daftar-produk" aria-labelledby="catalog-heading">
              <header className={s.catalogHeader}>
                <div>
                  <p className={s.eyebrow}>Katalog kategori</p>
                  <h2 id="catalog-heading">Produk {category.name}</h2>
                </div>
                {groupedProducts !== null ? <span>{products.length} produk</span> : null}
              </header>
              {groupedProducts === null ? (
                <div className={productStyles.state} role="alert">
                  <p>Daftar produk sedang tidak dapat dimuat.</p>
                  <p>Silakan muat ulang halaman beberapa saat lagi.</p>
                </div>
              ) : products.length === 0 ? (
                <p className={productStyles.state} role="status">Belum ada produk yang diterbitkan untuk kategori ini.</p>
              ) : (
                <div className={s.catalogGrid}>
                  {products.map((product, index) => (
                    <Link className={s.productCard} key={product.id} href={"/produk/" + product.slug}>
                      <span className={s.productVisual}>
                        {product.featuredImage ? (
                          <Image
                            src={mediaUrl(product.featuredImage, "medium")}
                            alt={product.featuredImage.alt ?? product.name}
                            fill
                            sizes="(max-width: 680px) 100vw, (max-width: 1000px) 50vw, 33vw"
                            className={s.productImage}
                          />
                        ) : (
                          <TopographicLines seed={product.slug} className={s.productContour} />
                        )}
                        <span className={s.productIndex}>{String(index + 1).padStart(2, "0")}</span>
                      </span>
                      <span className={s.productCopy}>
                        <span className={s.productTitle}>{product.name}</span>
                        {product.summary ? <span className={s.productSummary}>{product.summary}</span> : null}
                        <span className={s.productLink}>Lihat detail <ArrowUpRight size={16} aria-hidden="true" /></span>
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    );
  }

  const nextCategory = categories?.find((item) => item.specialType === special.nextSpecialType) ?? null;
  const nextTheme = nextCategory ? categoryTheme(nextCategory) : null;
  const nextVars = nextTheme
    ? { "--rz-bg1": nextTheme.palette.bg, "--rz-ln": nextTheme.palette.line, "--rz-hl": nextTheme.palette.hl } as CSSProperties
    : undefined;

  return (
    <div className={`${productStyles.page} ${productStyles["t-" + category.slug] ?? ""}`} style={vars}>
      <section className={`${productStyles["c-hero"]} ${productStyles.sm}`} aria-labelledby="product-category-heading">
        <ContourArt className={productStyles.art} viewBox="0 0 1600 900" align="xMaxYMid slice" cx={1300} cy={430} count={28} step={34} r0={40} phase={theme.phase} sx={1.25} highlight={[9, 17]} />
        <div className={`${productStyles.in} ${productStyles["c-ht"]}`}>
          <Breadcrumb name={category.name} />
          <h1 id="product-category-heading">{category.name}</h1>
          <p className={productStyles.tg}>{special.tagline}</p>
          <p className={productStyles.ds}>{category.description || special.description}</p>
          {groupedProducts !== null ? <p className={productStyles.count}>{products.length} produk tersedia</p> : null}
          {products.length > 0 ? (
            <div className={productStyles["c-act"]}>
              <a className={`${productStyles["c-bt"]} ${productStyles.p}`} href="#daftar-produk">
                Lihat produk <ArrowUpRight size={19} strokeWidth={1.8} aria-hidden="true" />
              </a>
            </div>
          ) : null}
          <CategoryLinks category={category} links={links} />
        </div>
      </section>

      <div className={`${productStyles.sheet} ${productStyles.cs}`}>
        <div className={productStyles.in}>
          {groupedProducts === null ? (
            <div className={productStyles.state} role="alert">
              <p>Daftar produk sedang tidak dapat dimuat.</p>
              <p>Silakan muat ulang halaman beberapa saat lagi.</p>
            </div>
          ) : products.length === 0 ? (
            <p className={productStyles.state} role="status">Belum ada produk yang diterbitkan untuk kategori ini.</p>
          ) : (
            <ProductBrowser products={products.map(toView)} type={special.type} phase={theme.phase} />
          )}

          <section className={productStyles["c-req"]} aria-labelledby="cara-membuka">
            <h2 id="cara-membuka">{special.open.title}</h2>
            {special.open.steps ? (
              <>
                <ol className={productStyles["c-steps"]}>
                  {special.open.steps.map(([title, text], index) => (
                    <li key={title}><b>{index + 1}</b><h3>{title}</h3><p>{text}</p></li>
                  ))}
                </ol>
                <div className={productStyles["c-act"]}>
                  <a className={`${productStyles["c-bt"]} ${productStyles.s}`} href={EFORM_URL} target="_blank" rel="noopener noreferrer">
                    Buka rekening online <ArrowUpRight size={19} strokeWidth={1.8} aria-hidden="true" />
                  </a>
                  <a className={`${productStyles["c-bt"]} ${productStyles.o}`} href={LPS_RATE_URL} target="_blank" rel="noopener noreferrer">Cek bunga penjaminan LPS</a>
                </div>
              </>
            ) : (
              <>
                <div className={productStyles["c-cols"]}>
                  {special.open.cols?.map(([title, items]) => (
                    <div key={title}><h3>{title}</h3><ul>{items.map((item) => <li key={item}>{item}</li>)}</ul></div>
                  ))}
                </div>
                {special.open.note ? <p className={productStyles["c-note"]}>{special.open.note}</p> : null}
              </>
            )}
          </section>

          {nextCategory && nextTheme && nextVars ? (
            <Link className={productStyles["c-next"]} href={"/produk/" + nextCategory.slug} style={nextVars}>
              <ContourArt className={productStyles.pa} viewBox="0 0 600 600" align="xMaxYMax slice" cx={470} cy={470} count={26} step={26} r0={20} phase={nextTheme.phase} highlight={[8, 16]} />
              <span className={productStyles["c-nt"]}>
                <span className={productStyles["c-nn"]}>Lanjut ke {nextCategory.name}</span>
                <span className={productStyles["c-nd"]}>{CATEGORY_BY_SPECIAL_TYPE[special.nextSpecialType].tagline}</span>
              </span>
              <span className={productStyles.ar}><ArrowUpRight size={19} strokeWidth={1.8} aria-hidden="true" /></span>
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}

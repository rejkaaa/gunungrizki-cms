import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import ContourArt from "@/components/home/ContourArt";
import { getPublishedProducts, mediaUrl, type Product } from "@/lib/api";
import { CATEGORIES, CATEGORY_SLUGS, EFORM_URL, LPS_RATE_URL, type ProductCategorySlug } from "@/lib/produk-kategori";
import ProductBrowser, { type ProductView } from "./ProductBrowser";
import s from "./Produk.module.css";

export type { ProductCategorySlug };

const toView = (p: Product): ProductView => ({
  id: p.id,
  slug: p.slug,
  name: p.name,
  summary: p.summary,
  image: p.featuredImage ? { src: mediaUrl(p.featuredImage, "medium"), alt: p.featuredImage.alt ?? p.name } : null,
  interestRate: p.interestRate,
  interestNote: p.interestNote,
  minimumAmount: p.minimumAmount,
  adminFee: p.adminFee,
  tenorMin: p.tenorMonthsMin,
  tenorMax: p.tenorMonthsMax,
  benefits: [...p.benefits].sort((a, b) => a.order - b.order).map((b) => b.text),
  requirements: [...p.requirements].sort((a, b) => a.order - b.order).map((r) => r.text),
});

export default async function ProductCategoryPage({ slug }: { slug: ProductCategorySlug }) {
  const category = CATEGORIES[slug];
  const nextCat = CATEGORIES[category.next];
  const groupedProducts = await getPublishedProducts();
  const products = groupedProducts?.[category.type] ?? [];
  const pal = category.palette;
  const vars = { "--rz-bg1": pal.bg, "--rz-ln": pal.line, "--rz-hl": pal.hl } as CSSProperties;
  const npal = nextCat.palette;

  return (
    <div className={`${s.page} ${s[`t-${slug}`]}`} style={vars}>
      <section className={`${s["c-hero"]} ${s.sm}`} aria-labelledby="product-category-heading">
        <ContourArt className={s.art} viewBox="0 0 1600 900" align="xMaxYMid slice" cx={1300} cy={430} count={28} step={34} r0={40} phase={category.phase} sx={1.25} highlight={[9, 17]} />
        <div className={`${s.in} ${s["c-ht"]}`}>
          <nav className={s.bcrumb} aria-label="Breadcrumb">
            <Link href="/">Beranda</Link>
            <span aria-hidden="true">/</span>
            <span>Produk</span>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{category.label}</span>
          </nav>
          <h1 id="product-category-heading">{category.label}</h1>
          <p className={s.tg}>{category.tagline}</p>
          <p className={s.ds}>{category.description}</p>
          {groupedProducts !== null ? <p className={s.count}>{products.length} produk tersedia</p> : null}
          {products.length > 0 ? (
            <div className={s["c-act"]}>
              <a className={`${s["c-bt"]} ${s.p}`} href="#daftar-produk">
                Lihat produk <ArrowUpRight size={19} strokeWidth={1.5} aria-hidden="true" />
              </a>
            </div>
          ) : null}
          <nav className={s["c-pills"]} aria-label="Kelompok layanan">
            {CATEGORY_SLUGS.map((k) => (
              <Link key={k} className={s["c-pill"]} href={`/produk/${k}`} aria-current={k === slug ? "page" : undefined}>
                {CATEGORIES[k].label}
              </Link>
            ))}
          </nav>
        </div>
      </section>

      <div className={`${s.sheet} ${s.cs}`}>
        <div className={s.in}>
          {groupedProducts === null ? (
            <div className={s.state} role="alert">
              <p>Daftar produk sedang tidak dapat dimuat.</p>
              <p>Silakan muat ulang halaman beberapa saat lagi.</p>
            </div>
          ) : products.length === 0 ? (
            <p className={s.state} role="status">
              Belum ada produk yang diterbitkan untuk kategori ini.
            </p>
          ) : (
            <ProductBrowser products={products.map(toView)} type={category.type} phase={category.phase} />
          )}

          <section className={s["c-req"]} aria-labelledby="cara-membuka">
            <h2 id="cara-membuka">{category.open.title}</h2>
            {category.open.steps ? (
              <>
                <ol className={s["c-steps"]}>
                  {category.open.steps.map(([t, d], i) => (
                    <li key={t}>
                      <b>{i + 1}</b>
                      <h3>{t}</h3>
                      <p>{d}</p>
                    </li>
                  ))}
                </ol>
                <div className={s["c-act"]}>
                  <a className={`${s["c-bt"]} ${s.s}`} href={EFORM_URL} target="_blank" rel="noopener noreferrer">
                    Buka rekening online <ArrowUpRight size={19} strokeWidth={1.5} aria-hidden="true" />
                  </a>
                  <a className={`${s["c-bt"]} ${s.o}`} href={LPS_RATE_URL} target="_blank" rel="noopener noreferrer">
                    Cek bunga penjaminan LPS
                  </a>
                </div>
              </>
            ) : (
              <>
                <div className={s["c-cols"]}>
                  {category.open.cols?.map(([t, list]) => (
                    <div key={t}>
                      <h3>{t}</h3>
                      <ul>{list.map((x) => <li key={x}>{x}</li>)}</ul>
                    </div>
                  ))}
                </div>
                {category.open.note ? <p className={s["c-note"]}>{category.open.note}</p> : null}
              </>
            )}
          </section>

          <Link
            className={s["c-next"]}
            href={`/produk/${category.next}`}
            style={{ "--rz-bg1": npal.bg, "--rz-ln": npal.line, "--rz-hl": npal.hl } as CSSProperties}
          >
            <ContourArt className={s.pa} viewBox="0 0 600 600" align="xMaxYMax slice" cx={470} cy={470} count={26} step={26} r0={20} phase={nextCat.phase} highlight={[8, 16]} />
            <span className={s["c-nt"]}>
              <span className={s["c-nn"]}>Lanjut ke {nextCat.label}</span>
              <span className={s["c-nd"]}>{nextCat.tagline}</span>
            </span>
            <span className={s.ar}>
              <ArrowUpRight size={19} strokeWidth={1.5} aria-hidden="true" />
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}

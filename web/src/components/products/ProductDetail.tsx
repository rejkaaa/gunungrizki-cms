import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { mediaUrl, type Product } from "@/lib/api";
import { waLink } from "@/lib/kontak";
import { EFORM_URL } from "@/lib/produk-kategori";
import { angkaBesar, barisSpesifikasi } from "@/lib/produk-tampil";
import { categoryTheme } from "./DynamicProductCategoryPage";
import p from "./Produk.module.css";
import ProductHero from "./ProductHero";
import ProductFacts from "./ProductFacts";
import s from "./ProductDetail.module.css";

const urutkan = <T extends { order: number }>(items: T[] | undefined) =>
  [...(items ?? [])].sort((a, b) => a.order - b.order);

/** Isi HTML dianggap kosong bila tidak ada teks atau gambar. */
const adaIsi = (html: string) => /<img\b/i.test(html) || html.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim().length > 0;

/** Halaman satu produk dengan tampilan Jelajah: kartu produk, spesifikasi, syarat, dan tindak lanjut. */
export default function ProductDetail({ product }: { product: Product }) {
  const category = product.category;
  const tipe = category.specialType;
  const theme = categoryTheme(category);
  const vars = {
    "--rz-bg1": theme.palette.bg,
    "--rz-ln": theme.palette.line,
    "--rz-hl": theme.palette.hl,
    "--cc": theme.palette.hl,
  } as CSSProperties;

  const benefits = urutkan(product.benefits).map((item) => item.text);
  const tags = benefits.filter((b) => b.length <= 40).slice(0, 3);
  const figure = angkaBesar({
    tipe,
    interestRate: product.interestRate,
    rateUnit: product.rateUnit,
    rates: product.rates,
  });
  const specs = barisSpesifikasi({
    tipe,
    interestNote: product.interestNote,
    minimumAmount: product.minimumAmount,
    amountMax: product.amountMax,
    adminFee: product.adminFee,
    tenorMin: product.tenorMonthsMin,
    tenorMax: product.tenorMonthsMax,
    rateUnit: product.rateUnit,
    rateKind: product.rateKind,
    rates: product.rates,
    specs: urutkan(product.specs),
  });
  const tanya = waLink(`Halo BPR Gunung Rizki, saya ingin bertanya tentang ${product.name}.`);

  return (
    <div className={`${p.page} ${p["t-" + category.slug] ?? ""} ${s.page}`} style={vars}>
      <div className={p.in}>
        <nav className={s.bc} aria-label="Breadcrumb">
          <Link href="/">Beranda</Link>
          <span aria-hidden="true">/</span>
          <span>Produk</span>
          <span aria-hidden="true">/</span>
          <Link href={`/produk/${category.slug}`}>{category.name}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{product.name}</span>
        </nav>

        <article className={p.sw}>
          <ProductHero
            as="h1"
            priority
            name={product.name}
            summary={product.summary}
            tags={tags}
            phase={theme.phase}
            image={
              product.featuredImage
                ? {
                    src: mediaUrl(product.featuredImage, "large"),
                    alt: product.featuredImage.alt ?? product.name,
                    width: product.featuredImage.width,
                    height: product.featuredImage.height,
                  }
                : null
            }
          />
          <ProductFacts figure={figure} specs={specs} />

          {adaIsi(product.content) ? (
            <section className={s.keterangan} aria-labelledby="keterangan-produk">
              <h2 id="keterangan-produk">Keterangan</h2>
              <div className="article-body" dangerouslySetInnerHTML={{ __html: product.content }} />
            </section>
          ) : null}

          <div className={p["c-act"]}>
            <a className={`${p["c-bt"]} ${p.s}`} href={tanya} target="_blank" rel="noopener noreferrer">
              Tanya produk ini <ArrowUpRight size={19} strokeWidth={1.8} aria-hidden="true" />
            </a>
            {tipe && tipe !== "KREDIT" ? (
              <a className={`${p["c-bt"]} ${p.o}`} href={EFORM_URL} target="_blank" rel="noopener noreferrer">
                Buka rekening online
              </a>
            ) : null}
            <Link className={`${p["c-bt"]} ${p.o}`} href={`/produk/${category.slug}`}>
              Lihat semua {category.name}
            </Link>
          </div>
        </article>

        <p className={p["c-note"]}>
          Informasi mengacu pada ketentuan BPR Gunung Rizki dan dapat berubah. Besaran dan ketentuan terbaru
          dijelaskan petugas di kantor.
        </p>
      </div>
    </div>
  );
}

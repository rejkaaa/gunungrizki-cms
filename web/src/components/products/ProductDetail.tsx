import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import ContourArt from "@/components/illustrations/ContourArt";
import { mediaUrl, type Product } from "@/lib/api";
import { OFFICE_DEFAULT } from "@/lib/footer-data";
import { waLink } from "@/lib/kontak";
import { EFORM_URL } from "@/lib/produk-kategori";
import { angkaBesar, barisSpesifikasi } from "@/lib/produk-tampil";
import { categoryTheme } from "./DynamicProductCategoryPage";
import p from "./Produk.module.css";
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
  const requirements = urutkan(product.requirements).map((item) => item.text);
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
  const mapUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(OFFICE_DEFAULT.address)}`;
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
          <div className={p["cb-top"]}>
            {product.featuredImage ? (
              <>
                <Image
                  src={mediaUrl(product.featuredImage, "large")}
                  alt={product.featuredImage.alt ?? product.name}
                  fill
                  priority
                  sizes="(max-width: 1248px) 100vw, 1248px"
                  className={p.photo}
                />
                <span className={p.shade} aria-hidden="true" />
              </>
            ) : (
              <ContourArt
                className={p.pa}
                viewBox="0 0 600 600"
                align="xMaxYMax slice"
                cx={470}
                cy={470}
                count={26}
                step={26}
                r0={20}
                phase={theme.phase}
                highlight={[8, 16]}
              />
            )}
            <div className={p["cb-tc"]}>
              <h1 className={p["cb-name"]}>{product.name}</h1>
              {product.summary ? <p className={p["cb-desc"]}>{product.summary}</p> : null}
              {tags.length > 0 ? (
                <div className={p["c-tags"]}>
                  {tags.map((t) => (
                    <span key={t} className={p["c-tag"]}>{t}</span>
                  ))}
                </div>
              ) : null}
            </div>
            {figure ? (
              <div className={p["cb-fig"]}>
                <b>{figure.nilai}</b>
                <small>{figure.label}</small>
              </div>
            ) : null}
          </div>

          {specs.length > 0 ? (
            <dl className={p["cb-specs"]}>
              {specs.map(([k, v], i) => (
                <div key={`${k}-${i}`}><dt>{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          ) : null}

          {benefits.length > 0 || requirements.length > 0 ? (
            <div className={p.lists}>
              {benefits.length > 0 ? (
                <div>
                  <h2 className={s.sub}>Keunggulan</h2>
                  <ul>{benefits.map((b, i) => <li key={`${b}-${i}`}>{b}</li>)}</ul>
                </div>
              ) : null}
              {requirements.length > 0 ? (
                <div>
                  <h2 className={s.sub}>Persyaratan</h2>
                  <ul>{requirements.map((r, i) => <li key={`${r}-${i}`}>{r}</li>)}</ul>
                </div>
              ) : null}
            </div>
          ) : null}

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

        <section className={p["c-visit"]} aria-labelledby="datang-ke-kantor">
          <div>
            <h2 id="datang-ke-kantor" className={s.visitTitle}>Datang ke kantor, kami jelaskan langsung</h2>
            <p className={s.visitText}>Petugas menjelaskan syarat dan biaya, lalu membantu prosesnya dari awal.</p>
          </div>
          <div>
            <address>{OFFICE_DEFAULT.address}</address>
            <div className={p["c-act"]}>
              <a className={`${p["c-bt"]} ${p.s}`} href={mapUrl} target="_blank" rel="noopener noreferrer">
                Kunjungi kantor <ArrowUpRight size={19} strokeWidth={1.8} aria-hidden="true" />
              </a>
              <a className={`${p["c-bt"]} ${p.o}`} href={waLink("Halo BPR Gunung Rizki.")} target="_blank" rel="noopener noreferrer">
                Chat WhatsApp
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

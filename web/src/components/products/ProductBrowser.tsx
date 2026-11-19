"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import ContourArt from "@/components/illustrations/ContourArt";
import ProductCalc from "./ProductCalc";
import { waLink } from "@/lib/kontak";
import s from "./Produk.module.css";

export type ProductView = {
  id: string;
  slug: string;
  name: string;
  summary: string | null;
  image: { src: string; alt: string } | null;
  interestRate: string | null;
  interestNote: string | null;
  minimumAmount: string | null;
  adminFee: string | null;
  tenorMin: number | null;
  tenorMax: number | null;
  benefits: string[];
  requirements: string[];
};

type Props = { products: ProductView[]; type: "TABUNGAN" | "DEPOSITO" | "KREDIT"; phase: number };

const formatRate = (rate: string) => {
  const value = rate.trim();
  return /^\d+(?:[.,]\d+)?$/.test(value) ? `${value}%` : value;
};

const shortRate = (p: ProductView) => {
  const rate = p.interestRate?.trim();
  return rate && rate.length <= 12 ? formatRate(rate) : null;
};

/** Daftar produk (pemilih) di kiri dan panel produk terpilih di kanan. */
export default function ProductBrowser({ products, type, phase }: Props) {
  const [at, setAt] = useState(0);
  const [ready, setReady] = useState(false);
  const [box, setBox] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const selRef = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const place = () => {
      const b = items.current[at];
      if (b) setBox({ x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight });
    };
    place();
    const raf = requestAnimationFrame(() => setReady(true));
    const ro = new ResizeObserver(place);
    if (selRef.current) ro.observe(selRef.current);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [at, products.length]);

  const onKey = (e: KeyboardEvent) => {
    const keys = ["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight", "Home", "End"];
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    const last = products.length - 1;
    const n =
      e.key === "Home" ? 0 : e.key === "End" ? last : (at + (e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1) + products.length) % products.length;
    setAt(n);
    items.current[n]?.focus();
  };

  const p = products[at];
  const specs: [string, string][] = [];
  if (p.interestRate) specs.push(["Suku bunga", formatRate(p.interestRate)]);
  if (p.interestNote) specs.push(["Catatan bunga", p.interestNote]);
  if (p.minimumAmount) specs.push([type === "KREDIT" ? "Plafon minimum" : "Setoran minimum", p.minimumAmount]);
  if (p.adminFee) specs.push(["Biaya administrasi", p.adminFee]);
  if (p.tenorMin != null || p.tenorMax != null) {
    const t = p.tenorMin != null && p.tenorMax != null && p.tenorMin !== p.tenorMax ? `${p.tenorMin}–${p.tenorMax} bulan` : `${p.tenorMin ?? p.tenorMax} bulan`;
    specs.push(["Jangka waktu", t]);
  }
  const tags = p.benefits.filter((b) => b.length <= 40).slice(0, 3);
  const fig = shortRate(p);

  return (
    <div className={`${s.cb} ${s["c-top"]}`} id="daftar-produk">
      <div ref={selRef} className={s["cb-sel"]} role="tablist" aria-orientation="vertical" aria-label="Pilih produk" onKeyDown={onKey}>
        <span
          className={s["cb-ind"]}
          aria-hidden="true"
          style={{ "--x": `${box.x}px`, "--y": `${box.y}px`, "--w": `${box.w}px`, "--h": `${box.h}px`, transition: ready ? undefined : "none" } as CSSProperties}
        />
        {products.map((x, i) => (
          <button
            key={x.id}
            ref={(el) => {
              items.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`produk-tab-${i}`}
            className={s["cb-it"]}
            aria-selected={i === at}
            aria-controls="produk-panel"
            tabIndex={i === at ? 0 : -1}
            onClick={() => setAt(i)}
          >
            <span>
              <span className={s["cb-in"]}>{x.name}</span>
            </span>
            {shortRate(x) ? <span className={s["cb-if"]}>{shortRate(x)}</span> : null}
          </button>
        ))}
      </div>

      <div className={s["cb-stage"]} id="produk-panel" role="tabpanel" aria-labelledby={`produk-tab-${at}`}>
        <div key={`product-info-${p.id}`} className={ready ? s.sw : undefined}>
          <div className={s["cb-top"]}>
            {p.image ? (
              <>
                <Image src={p.image.src} alt={p.image.alt} fill sizes="(max-width: 900px) 100vw, 60vw" className={s.photo} />
                <span className={s.shade} aria-hidden="true" />
              </>
            ) : (
              <ContourArt className={s.pa} viewBox="0 0 600 600" align="xMaxYMax slice" cx={470} cy={470} count={26} step={26} r0={20} phase={phase + at * 0.9} highlight={[8, 16]} />
            )}
            <div className={s["cb-tc"]}>
              <h2 className={s["cb-name"]}>{p.name}</h2>
              {p.summary ? <p className={s["cb-desc"]}>{p.summary}</p> : null}
              {tags.length > 0 ? (
                <div className={s["c-tags"]}>
                  {tags.map((t) => (
                    <span key={t} className={s["c-tag"]}>{t}</span>
                  ))}
                </div>
              ) : null}
            </div>
            {fig ? (
              <div className={s["cb-fig"]}>
                <b>{fig}</b>
                <small>suku bunga</small>
              </div>
            ) : null}
          </div>

          {specs.length > 0 ? (
            <dl className={s["cb-specs"]}>
              {specs.map(([k, v]) => (
                <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          ) : null}

          {p.benefits.length > 0 || p.requirements.length > 0 ? (
            <div className={s.lists}>
              {p.benefits.length > 0 ? (
                <div>
                  <h3>Keunggulan</h3>
                  <ul>{p.benefits.map((b) => <li key={b}>{b}</li>)}</ul>
                </div>
              ) : null}
              {p.requirements.length > 0 ? (
                <div>
                  <h3>Persyaratan</h3>
                  <ul>{p.requirements.map((r) => <li key={r}>{r}</li>)}</ul>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <ProductCalc
          type={type}
        />

        <div className={s["c-act"]}>
          <Link className={`${s["c-bt"]} ${s.s}`} href={`/produk/${p.slug}`}>
            Lihat detail <ArrowUpRight size={19} strokeWidth={1.5} aria-hidden="true" />
          </Link>
          <a className={`${s["c-bt"]} ${s.o}`} href={waLink(`Halo BPR Gunung Rizki, saya ingin bertanya tentang ${p.name}.`)} target="_blank" rel="noopener noreferrer">
            Tanya produk ini
          </a>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import ProductHero from "./ProductHero";
import ProductFacts from "./ProductFacts";
import { angkaBesar, barisSpesifikasi, type BarisBunga, type SatuanBunga } from "@/lib/produk-tampil";
import s from "./Produk.module.css";

export type ProductView = {
  id: string;
  slug: string;
  name: string;
  summary: string | null;
  image: { src: string; alt: string; width: number | null; height: number | null } | null;
  interestRate: string | null;
  interestNote: string | null;
  minimumAmount: string | null;
  adminFee: string | null;
  tenorMin: number | null;
  tenorMax: number | null;
  amountMax?: string | null;
  rateUnit?: SatuanBunga;
  rateKind?: "TENOR" | "SALDO" | null;
  rates?: BarisBunga[];
  specs?: { label: string; value: string }[];
  benefits: string[];
};

type Props = { products: ProductView[]; type: "TABUNGAN" | "DEPOSITO" | "KREDIT"; phase: number };

const angkaProduk = (p: ProductView, type: Props["type"]) =>
  angkaBesar({ tipe: type, interestRate: p.interestRate, rateUnit: p.rateUnit, rates: p.rates });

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
  const specs = barisSpesifikasi({
    tipe: type,
    interestNote: p.interestNote,
    minimumAmount: p.minimumAmount,
    amountMax: p.amountMax,
    adminFee: p.adminFee,
    tenorMin: p.tenorMin,
    tenorMax: p.tenorMax,
    rateUnit: p.rateUnit,
    rateKind: p.rateKind,
    rates: p.rates,
    specs: p.specs,
  });
  const tags = p.benefits.filter((b) => b.length <= 40).slice(0, 3);
  const fig = angkaProduk(p, type);

  return (
    <div className={`${s.cb} ${s["c-top"]}`} id="daftar-produk">
      <div ref={selRef} className={s["cb-sel"]} role="tablist" aria-orientation="vertical" aria-label="Pilih produk" onKeyDown={onKey} data-lenis-prevent>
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
            {angkaProduk(x, type) ? <span className={s["cb-if"]}>{angkaProduk(x, type)!.nilai}</span> : null}
          </button>
        ))}
      </div>

      <div className={s["cb-stage"]} id="produk-panel" role="tabpanel" aria-labelledby={`produk-tab-${at}`}>
        <div key={`product-info-${p.id}`} className={ready ? s.sw : undefined}>
          <ProductHero name={p.name} summary={p.summary} tags={tags} image={p.image} phase={phase + at * 0.9} />
          <ProductFacts figure={fig} specs={specs} />
        </div>
      </div>
    </div>
  );
}

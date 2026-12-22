import type { CSSProperties } from "react";
import { Download } from "lucide-react";
import Image from "next/image";
import ContourArt from "@/components/illustrations/ContourArt";
import { mediaUrl } from "@/lib/api";
import { labelKategori, paletteOf, type ArsipDoc } from "@/lib/laporan";
import s from "./Laporan.module.css";

/** Kartu sampul di rak. Seluruh kartu adalah satu tautan unduhan PDF. */
export default function DocCard({ doc, year, index }: { doc: ArsipDoc; year: number; index: number }) {
  const pal = paletteOf(doc.category);
  return (
    <li
      className={s.cv}
      style={{ "--rz-bg1": pal.bg, "--rz-ln": pal.line, "--rz-hl": pal.line, "--i": index } as CSSProperties}
    >
      <a href={doc.url} className={s.link} aria-label={`Unduh ${doc.title}, PDF ${doc.sizeLabel}`}>
        <span className={s.cvc}>
          {doc.coverImage ? (
            <>
              <Image
                className={s.coverImage}
                src={mediaUrl(doc.coverImage, "medium")}
                alt=""
                fill
                unoptimized
                sizes="(max-width: 640px) 168px, 200px"
              />
              <span className={s.coverShade} aria-hidden="true" />
            </>
          ) : (
            <ContourArt
              className={s.pa}
              viewBox="0 0 300 400"
              align="xMaxYMax slice"
              cx={240} cy={330} count={16} step={22} r0={12}
              phase={index * 0.7 + (doc.category.slug.length % 5)}
            />
          )}
          <span className={s.ch}>
            <span className={s.cy}>{year}</span>
            <span className={s.cb}>PDF</span>
          </span>
          <span className={s.ct}>{labelKategori(doc.category)}</span>
        </span>
        <span className={s.cm}>
          <span>
            <span className={s.cn}>{doc.title}</span>
            <span className={s.cs}>PDF {doc.sizeLabel}</span>
          </span>
          <Download size={18} className={s.dli} aria-hidden="true" />
        </span>
      </a>
    </li>
  );
}

import { Download } from "lucide-react";
import ContourArt from "@/components/illustrations/ContourArt";
import { labelKategori, type ArsipDoc } from "@/lib/laporan";
import s from "./Laporan.module.css";

/** Sorotan satu dokumen yang paling baru diunggah. Tanpa tanggal. */
export default function RecentCard({ doc }: { doc: ArsipDoc }) {
  return (
    <a className={s.recent} href={doc.url} aria-label={`Unduh ${doc.title}, PDF ${doc.sizeLabel}`}>
      <ContourArt
        className={s.pa}
        viewBox="0 0 600 600"
        align="xMaxYMax slice"
        cx={470} cy={470} count={26} step={26} r0={20} phase={3.1}
      />
      <span className={s.nt}>
        <span className={s.tag}>Terbaru</span>
        <span className={s.nn}>{doc.title}</span>
        <span className={s.nm}>
          {labelKategori(doc.category)} &middot; PDF {doc.sizeLabel}
        </span>
      </span>
      <span className={s.rdl}>
        Unduh PDF <Download size={18} aria-hidden="true" />
      </span>
    </a>
  );
}

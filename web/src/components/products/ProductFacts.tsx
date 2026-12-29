import type { AngkaBesar } from "@/lib/produk-tampil";
import s from "./Produk.module.css";

type Props = { figure: AngkaBesar | null; specs: [string, string][] };

/** "suku bunga per tahun, hingga" -> judul "Suku bunga hingga", keterangan "per tahun". */
function pecahLabel(label: string): [string, string] {
  const m = label.match(/^suku bunga\s*(per \w+)?(?:,\s*(.+))?$/i);
  if (!m) return ["Suku bunga", label];
  return [m[2] ? `Suku bunga ${m[2]}` : "Suku bunga", m[1] ?? ""];
}

/**
 * Angka kunci (bunga dan dua rincian pertama) berjajar, sisanya daftar label dan nilai.
 * Semua produk memakai susunan yang sama, dengan atau tanpa gambar.
 */
export default function ProductFacts({ figure, specs }: Props) {
  const kunci = specs.slice(0, figure ? 2 : 3);
  const sisa = specs.slice(kunci.length);
  if (!figure && specs.length === 0) return null;
  const [judul, satuan] = figure ? pecahLabel(figure.label) : ["", ""];

  return (
    <div className={s["cb-facts"]}>
      <div className={s["cb-kf"]}>
        {figure ? (
          <div className={`${s.k} ${s.r}`}>
            <span>{judul}</span>
            <b>{figure.nilai}</b>
            {satuan ? <small>{satuan}</small> : null}
          </div>
        ) : null}
        {kunci.map(([k, v], i) => (
          <div key={`${k}-${i}`} className={s.k}>
            <span>{k}</span>
            <b>{v}</b>
          </div>
        ))}
      </div>
      {sisa.length > 0 ? (
        <dl className={s["cb-rows"]}>
          {sisa.map(([k, v], i) => (
            <div key={`${k}-${i}`}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}

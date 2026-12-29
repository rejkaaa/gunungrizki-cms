import Image from "next/image";
import type { ElementType } from "react";
import ContourArt from "@/components/illustrations/ContourArt";
import s from "./Produk.module.css";

export type HeroImage = { src: string; alt: string; width: number | null; height: number | null };

type Props = {
  name: string;
  summary: string | null;
  tags: string[];
  image: HeroImage | null;
  phase: number;
  /** Judul halaman (h1) di halaman satu produk, h2 di daftar produk. */
  as?: "h1" | "h2";
  priority?: boolean;
};

/** Gambar yang lebih lebar dari rasio ini dianggap poster: tampil utuh, tanpa teks di atasnya. */
const RASIO_POSTER = 1.4;

export const adalahPoster = (image: HeroImage | null) =>
  !!image && !!image.width && !!image.height && image.width / image.height >= RASIO_POSTER;

/**
 * Kartu atas produk. Tiga bentuk:
 * - poster lebar: hanya gambar (nama tetap ada untuk pembaca layar), karena poster sudah memuat nama dan ringkasan;
 * - gambar biasa: gambar di samping teks, tidak pernah di belakang teks;
 * - tanpa gambar: kartu berwarna dengan ilustrasi kontur.
 */
export default function ProductHero({ name, summary, tags, image, phase, as: Judul = "h2", priority }: Props) {
  const poster = adalahPoster(image);
  const H: ElementType = Judul;
  const bentuk = poster ? ` ${s.hw}` : image ? ` ${s.hi}` : "";

  return (
    <div className={`${s["cb-top"]}${bentuk}`}>
      {!poster && !image ? (
        <ContourArt className={s.pa} viewBox="0 0 600 600" align="xMaxYMax slice" cx={470} cy={470} count={26} step={26} r0={20} phase={phase} highlight={[8, 16]} />
      ) : null}
      {image ? (
        <figure className={s["cb-pic"]}>
          {poster ? (
            <Image src={image.src} alt={image.alt} width={image.width!} height={image.height!} sizes="(max-width: 900px) 100vw, 60vw" priority={priority} className={s["cb-img"]} />
          ) : (
            <Image src={image.src} alt={image.alt} fill sizes="(max-width: 900px) 100vw, 30vw" priority={priority} className={s.photo} />
          )}
        </figure>
      ) : null}
      <div className={`${s["cb-tc"]}${poster ? ` ${s.vh}` : ""}`}>
        <H className={s["cb-name"]}>{name}</H>
        {summary ? <p className={s["cb-desc"]}>{summary}</p> : null}
        {tags.length > 0 ? (
          <div className={s["c-tags"]}>
            {tags.map((t) => (
              <span key={t} className={s["c-tag"]}>{t}</span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

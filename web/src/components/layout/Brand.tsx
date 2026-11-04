import Image, { type StaticImageData } from "next/image";
import Link from "next/link";

import logoWarna from "@/assets/logonama_warna.png";
import logoPutih from "@/assets/logonama_putih.png";

/**
 * "color" = logo berwarna asli (biru + oranye), hanya untuk latar terang (header).
 * "white" = logo putih, untuk latar navy gelap (footer). Jangan taruh logo biru di latar gelap:
 * kontrasnya hanya 1,9:1 dan kata "gunung rizki" menghilang.
 */
export type BrandTone = "color" | "white";
/** "header" = tinggi 28 px. "footer" = tinggi 32 px. */
export type BrandVariant = "header" | "footer";

const LOGO: Record<BrandTone, StaticImageData | null> = {
  color: logoWarna,
  white: logoPutih,
};

const HEIGHT_PX: Record<BrandVariant, number> = { header: 28, footer: 32 };
const HEADER_LOGO_WIDTH_PX = 168;
const IMAGE_CLASS: Record<BrandVariant, string> = {
  header: "gr-brand__logo",
  footer: "gr-brand__logo",
};

type BrandProps = {
  tone?: BrandTone;
  variant?: BrandVariant;
  /**
   * Muat logo segera (loading="eager") untuk logo di layar pertama, yaitu header.
   * Di Next 16 prop `priority` pada next/image sudah usang; untuk gambar kecil seperti
   * logo, `loading="eager"` lebih tepat daripada `preload`.
   */
  eager?: boolean;
};

export default function Brand({ tone = "color", variant = "header", eager = false }: BrandProps) {
  const logo = LOGO[tone];

  // Kedua varian header memakai kotak ukuran sama agar pergantian logo putih/warna
  // saat scroll tidak mengubah ukuran maupun posisi navbar.
  const height = HEIGHT_PX[variant];
  const width = logo
    ? variant === "header"
      ? HEADER_LOGO_WIDTH_PX
      : Math.round((height * logo.width) / logo.height)
    : undefined;

  return (
    <Link href="/" className="gr-brand" aria-label="BPR Gunung Rizki, ke beranda">
      {logo && width ? (
        <Image
          src={logo}
          alt=""
          width={width}
          height={height}
          loading={eager ? "eager" : undefined}
          className={IMAGE_CLASS[variant]}
          style={variant === "header" ? { width, height } : { width: "auto" }}
        />
      ) : (
        <span className="gr-brand__text">BPR Gunung Rizki</span>
      )}
    </Link>
  );
}

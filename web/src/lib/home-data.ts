import { mediaUrl, type SliderItem } from "@/lib/api";

export type Palette = { bg: string; line: string; hl: string };

export type HeroSlide = {
  id: string;
  name: string;
  tagline: string;
  text?: string;
  /** URL gambar dari CMS. Bila kosong, dipakai ilustrasi kontur. */
  image?: string;
  /** Rasio gambar sumber desktop (lebar / tinggi). */
  imageRatio?: number;
  /** URL gambar mobile dari CMS. Bila kosong, dipakai fallback gambar desktop. */
  mobileImage?: string;
  /** Rasio gambar sumber mobile (lebar / tinggi). */
  mobileImageRatio?: number;
  palette: Palette;
  phase: number;
};

export type ServiceGroup = {
  key: string;
  name: string;
  description: string;
  href: string;
  palette: Palette;
  image?: string;
  imageFocalX?: number;
  imageFocalY?: number;
};

export const PALETTES: Palette[] = [
  { bg: "#0D2820", line: "#E8C468", hl: "#F2B84B" },
  { bg: "#0C2431", line: "#7FD1C4", hl: "#5CC8D6" },
  { bg: "#34190F", line: "#F2A777", hl: "#F27F4B" },
];
/** Tiga kelompok layanan. Rute tetap /produk/{tabungan|deposito|kredit}. */
export const SERVICE_GROUPS: ServiceGroup[] = [
  {
    key: "tabungan",
    name: "Tabungan",
    description: "Simpan dana harian maupun berencana, setor dan tarik langsung di kantor.",
    href: "/produk/tabungan",
    palette: PALETTES[0],
  },
  {
    key: "deposito",
    name: "Deposito",
    description: "Simpanan berjangka dengan tenor pilihan, dijamin LPS sesuai ketentuan.",
    href: "/produk/deposito",
    palette: PALETTES[1],
  },
  {
    key: "kredit",
    name: "Kredit",
    description: "Modal usaha, kebutuhan keluarga, hingga pertanian, dengan survei langsung.",
    href: "/produk/kredit",
    palette: PALETTES[2],
  },
];

const PHASES = [0.9, 2.6, 4.3];

function mediaRatio(media: { width: number | null; height: number | null } | null | undefined) {
  return media?.width && media.height ? media.width / media.height : undefined;
}

/** Dipakai hanya bila CMS tidak mengembalikan banner aktif. */
const FALLBACK_SLIDES: HeroSlide[] = [
  { id: "f-1", name: "Tabungan", tagline: "Menabung dengan tenang.", text: "Setor dan tarik langsung di kantor, tercatat rapi di buku tabungan.", palette: PALETTES[0], phase: PHASES[0] },
  { id: "f-2", name: "Deposito", tagline: "Simpanan yang tumbuh dengan sabar.", text: "Pilih tenor yang sesuai. Simpanan dijamin LPS sesuai ketentuan.", palette: PALETTES[1], phase: PHASES[1] },
  { id: "f-3", name: "Kredit", tagline: "Tumbuh bersama usaha dan keluarga.", text: "Survei dan penjelasan langsung oleh petugas kami di kantor.", palette: PALETTES[2], phase: PHASES[2] },
];

/** Banner CMS memakai objek Media; tautan banner sengaja tidak dipakai. */
export function toHeroSlides(items: readonly SliderItem[] | null | undefined): HeroSlide[] {
  const list = items ?? [];
  if (list.length === 0) return FALLBACK_SLIDES;
  return list.map((s, k) => {
    const name = s.title?.trim() ?? "";
    return {
      id: s.id,
      name,
      tagline: name ? s.subtitle?.trim() ?? "" : "",
      text: name ? s.description?.trim() || undefined : undefined,
      image: mediaUrl(s.image),
      imageRatio: mediaRatio(s.image),
      mobileImage: s.mobileImage ? mediaUrl(s.mobileImage) : undefined,
      mobileImageRatio: mediaRatio(s.mobileImage),
      palette: PALETTES[k % PALETTES.length],
      phase: PHASES[k % PHASES.length] + k,
    };
  });
}

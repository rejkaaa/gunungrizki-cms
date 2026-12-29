import { WA_NUMBER } from "./kontak";

export type SocialKind = "facebook" | "instagram" | "youtube";

export type OfficeInfo = {
  address: string;
  email: string;
  phone: { text: string; href: string };
  /** Nomor internasional tanpa tanda baca, mis. 6281196998088. */
  whatsapp: string;
  socials: { kind: SocialKind; label: string; href: string }[];
  legalName: string;
  formerName: string;
};

/** Data kontak kantor dari pemilik situs. */
export const OFFICE_DEFAULT: OfficeInfo = {
  address: "Jl. Soekarno Hatta No. 132, Semarang",
  email: "cs@bprgunungrizki.co.id",
  phone: { text: "(024) 6705 442", href: "tel:+62246705442" },
  whatsapp: WA_NUMBER,
  socials: [
    { kind: "facebook", label: "Facebook BPR Gunung Rizki", href: "https://www.facebook.com/gunungrizki" },
    { kind: "instagram", label: "Instagram BPR Gunung Rizki", href: "https://www.instagram.com/bprgunungrizki/" },
    { kind: "youtube", label: "YouTube BPR Gunung Rizki", href: "https://www.youtube.com/@bprgunungrizki7478" },
  ],
  legalName: "PT BANK PEREKONOMIAN RAKYAT GUNUNG RIZKI PUSAKA UTAMA",
  formerName: "PT BANK PERKREDITAN RAKYAT GUNUNG RIZKI PUSAKA UTAMA",
};

/** 6281196998088 -> +62 811-9699-8088 */
export function formatPhone(n: string) {
  const m = /^62(\d{3})(\d{4})(\d+)$/.exec(n);
  return m ? `+62 ${m[1]}-${m[2]}-${m[3]}` : `+${n}`;
}

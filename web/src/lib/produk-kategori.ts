import type { ProductCategorySpecialType } from "@/lib/api";
import { PALETTES, SERVICE_GROUPS } from "@/lib/home-data";

export const EFORM_URL = "https://eform.gunungrizki.co.id/";
export const LPS_RATE_URL = "https://apps.lps.go.id/BankPesertaLPSRate";

type Step = [string, string];

export type CategoryConfig = {
  label: string;
  type: ProductCategorySpecialType;
  specialType: ProductCategorySpecialType;
  tagline: string;
  description: string;
  palette: (typeof PALETTES)[number];
  phase: number;
  next: "tabungan" | "deposito" | "kredit";
  nextSpecialType: ProductCategorySpecialType;
  /** Teks statis umum (bukan dari CMS). */
  open: { title: string; steps?: Step[]; cols?: [string, string[]][]; note?: string };
};

const g = (k: "tabungan" | "deposito" | "kredit") => SERVICE_GROUPS.find((x) => x.key === k)!;

/** Fase pola kontur tiap kategori khusus. SERVICE_GROUPS tidak membawa nilai ini. */
const PHASE_KATEGORI = { tabungan: 0.9, deposito: 2.6, kredit: 4.3 } as const;

export const CATEGORIES: Record<"tabungan" | "deposito" | "kredit", CategoryConfig> = {
  tabungan: {
    label: "Tabungan",
    type: "TABUNGAN",
    specialType: "TABUNGAN",
    tagline: "Menabung dengan tenang.",
    description: g("tabungan").description,
    palette: g("tabungan").palette,
    phase: PHASE_KATEGORI.tabungan,
    next: "deposito",
    nextSpecialType: "DEPOSITO",
    open: {
      title: "Cara membuka tabungan",
      steps: [
        ["Serahkan fotokopi KTP", "Ke Customer Service atau Funding Officer."],
        ["Isi formulir pembukaan rekening", "Petugas membantu mengisi formulir aplikasi."],
        ["Setor dana awal", "Di teller atau lewat transfer."],
      ],
    },
  },
  deposito: {
    label: "Deposito",
    type: "DEPOSITO",
    specialType: "DEPOSITO",
    tagline: "Simpanan yang tumbuh dengan sabar.",
    description: g("deposito").description,
    palette: g("deposito").palette,
    phase: PHASE_KATEGORI.deposito,
    next: "kredit",
    nextSpecialType: "KREDIT",
    open: {
      title: "Cara membuka deposito",
      steps: [
        ["Serahkan fotokopi KTP", "Ke Customer Service atau Funding Officer."],
        ["Isi formulir pengajuan deposito", "Petugas membantu mengisi formulir aplikasi."],
        ["Tempatkan dana", "Di teller atau lewat transfer."],
      ],
    },
  },
  kredit: {
    label: "Kredit",
    type: "KREDIT",
    specialType: "KREDIT",
    tagline: "Tumbuh bersama usaha dan keluarga.",
    description: g("kredit").description,
    palette: g("kredit").palette,
    phase: PHASE_KATEGORI.kredit,
    next: "tabungan",
    nextSpecialType: "TABUNGAN",
    open: {
      title: "Dokumen yang perlu disiapkan",
      cols: [
        ["Data diri", ["KTP", "Kartu Keluarga", "Surat nikah"]],
        ["Agunan", ["BPKB dan/atau sertifikat", "STNK, faktur, NJOP, dan STTS sebagai pendukung"]],
        ["Penghasilan", ["Slip gaji", "Buku tabungan", "Surat keterangan penghasilan"]],
      ],
      note: "Dokumen tambahan mengikuti produk dan dijelaskan petugas di kantor.",
    },
  },
};

export type ProductCategorySlug = keyof typeof CATEGORIES;
export const CATEGORY_SLUGS = Object.keys(CATEGORIES) as ProductCategorySlug[];

export const CATEGORY_BY_SPECIAL_TYPE: Record<ProductCategorySpecialType, CategoryConfig> = {
  TABUNGAN: CATEGORIES.tabungan,
  DEPOSITO: CATEGORIES.deposito,
  KREDIT: CATEGORIES.kredit,
};

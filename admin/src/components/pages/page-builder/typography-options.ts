export const FONT_SIZE_PRESETS = [10, 12, 14, 16, 18, 20, 24, 28, 32, 40, 48, 64, 72, 96, 120];

// Daftar font yang tersedia di situs publik. Nilai css harus sama dengan yang dipakai renderer web.
export const FONT_FAMILIES = [
  { id: "archivo", label: "Archivo", css: "Archivo, sans-serif" },
  { id: "mono", label: "DM Mono", css: '"DM Mono", monospace' },
  { id: "serif", label: "Georgia (serif)", css: "Georgia, serif" },
] as const;

export type FontFamilyId = (typeof FONT_FAMILIES)[number]["id"];

export function fontFamilyCss(id: string | undefined) {
  return FONT_FAMILIES.find((font) => font.id === id)?.css;
}

export function fontFamilyIdFromCss(css: string | null | undefined) {
  if (!css) return "";
  const normalized = css.replace(/'/g, '"').replace(/\s+/g, " ").trim().toLowerCase();
  return (
    FONT_FAMILIES.find((font) => font.css.replace(/'/g, '"').toLowerCase() === normalized)?.id ?? ""
  );
}

export const BASE_SIZE_PX: Record<string, number> = { small: 14, medium: 16, large: 20 };

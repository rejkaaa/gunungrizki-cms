/**
 * Model data blok Visi dan Misi (`vision-mission`) untuk admin.
 *
 * Disimpan di `Page.layoutData` -> block.props. Tidak ada tabel/migrasi baru.
 *
 *   props = {
 *     vision: string,        // kalimat visi, satu baris
 *     emphasis: string,      // kata kunci diberi warna aksen, dipisah koma (mis. "Berkarakter, Terpercaya")
 *     missions: Array<{
 *       id: string,          // stabil; dibuat sekali saat misi dibuat
 *       title: string,       // kalimat misi
 *       figure: string,      // angka pendukung, mis. "14", "Rp 1 T", "25 tahun" (opsional)
 *       caption: string,     // keterangan angka (opsional)
 *       mediaId?: string,    // foto dari Media Library (opsional); divalidasi API
 *       alt?: string,        // teks alternatif foto; kosong -> alt media -> kalimat misi
 *       media?: {...}        // HANYA dibaca: diisi API saat layout dibaca, tidak dikirim balik
 *     }>
 *   }
 *
 * Urutan array = urutan tampil. Efek gulir adalah perilaku renderer, TIDAK disimpan.
 * Batas harus sama dengan `api/.../vision-mission.util.ts`.
 */

export const VISION_MISSION_COMPONENT = "vision-mission" as const;

export const VISION_MISSION_LIMITS = {
  vision: 200,
  emphasis: 160,
  missions: 8,
  missionTitle: 240,
  figure: 24,
  caption: 280,
  alt: 200,
} as const;

export type VisionMissionMedia = {
  id: string;
  storedName: string;
  alt?: string | null;
  [key: string]: unknown;
};

export type VisionMissionItem = {
  id: string;
  title: string;
  figure: string;
  caption: string;
  mediaId?: string;
  alt?: string;
  media?: VisionMissionMedia | null;
};

export type VisionMissionProps = {
  vision: string;
  emphasis: string;
  missions: VisionMissionItem[];
};

/** Props awal: sengaja kosong (tidak ada fakta rekaan). */
export const VISION_MISSION_DEFAULT_PROPS: VisionMissionProps = {
  vision: "",
  emphasis: "",
  missions: [],
};

const isRecord = (v: unknown): v is Record<string, unknown> =>
  Boolean(v) && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));

export function newMissionId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Membaca props apa pun menjadi bentuk aman; misi tanpa id diberi id. Tidak mengubah objek asli. */
export function readVisionMission(props: Record<string, unknown>): VisionMissionProps {
  const raw = Array.isArray(props.missions) ? props.missions : [];
  const seen = new Set<string>();
  const missions: VisionMissionItem[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    let id = str(item.id);
    if (!id || seen.has(id)) id = newMissionId();
    seen.add(id);
    const mediaId = str(item.mediaId);
    const media =
      isRecord(item.media) && typeof item.media.id === "string" ? (item.media as VisionMissionMedia) : null;
    missions.push({
      id,
      title: str(item.title),
      figure: str(item.figure),
      caption: str(item.caption),
      ...(mediaId ? { mediaId } : {}),
      ...(str(item.alt) ? { alt: str(item.alt) } : {}),
      media,
    });
  }
  return { vision: str(props.vision), emphasis: str(props.emphasis), missions };
}

/** Konten yang cukup untuk dirender di website (dipakai `hasRenderablePageContent()`). */
export function hasVisionMissionContent(props: Record<string, unknown>) {
  const data = readVisionMission(props);
  return data.vision.trim().length > 0 || data.missions.some((m) => m.title.trim());
}

const norm = (w: string) => w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");

/** Kata kunci di `emphasis` yang tidak ada di kalimat visi (untuk peringatan di inspector). */
export function unmatchedEmphasis(vision: string, emphasis: string) {
  const words = new Set(vision.split(/\s+/).map(norm).filter(Boolean));
  return emphasis
    .split(/[,\n]/)
    .map((e) => e.trim())
    .filter((e) => e && !words.has(norm(e)));
}

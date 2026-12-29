import { randomUUID } from 'node:crypto';

/**
 * Sanitasi blok `vision-mission` (Visi dan Misi). Dipanggil dari `page-layout.util.ts`.
 * Semua teks diperlakukan sebagai TEKS BIASA; React di web meng-escape saat render.
 * Media foto per misi bersarang: `pages.service.ts` memakai `collectVisionMissionMediaIds` dan
 * `attachVisionMissionMedia`. Objek `media` (hasil enrichment) tidak pernah disalin ke data tersimpan.
 * Batas harus sama dengan `admin/.../vision-mission.ts`.
 */

export const VISION_MISSION_LIMITS = {
  vision: 200,
  emphasis: 160,
  missions: 8,
  missionTitle: 240,
  figure: 24,
  caption: 280,
  alt: 200,
} as const;

type Rec = Record<string, unknown>;
const isRecord = (v: unknown): v is Rec =>
  Boolean(v) && typeof v === 'object' && !Array.isArray(v);

/** Teks satu baris: tanpa karakter kontrol, baris baru jadi spasi, dipotong ke `max`. */
function text(value: unknown, max: number) {
  if (typeof value !== 'string') return '';
  const s = value
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\s*\n+\s*/g, ' ')
    .trim();
  return s.length > max ? s.slice(0, max).trimEnd() : s;
}

/** ID media dipertahankan apa adanya (maks 128) supaya `validateLayoutMedia()` menolak yang tidak ada. */
const rawMediaId = (v: unknown) =>
  typeof v === 'string' && v.trim() && v.length <= 128 ? v.trim() : null;

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const cleanId = (v: unknown) =>
  typeof v === 'string' && ID_PATTERN.test(v) ? v : null;

export function sanitizeVisionMissionProps(props: unknown): Rec {
  const source = isRecord(props) ? props : {};
  const raw = Array.isArray(source.missions)
    ? source.missions.slice(0, VISION_MISSION_LIMITS.missions)
    : [];
  const seen = new Set<string>();
  const missions: Rec[] = [];

  for (const item of raw) {
    if (!isRecord(item)) continue;
    let id = cleanId(item.id);
    if (!id || seen.has(id)) id = randomUUID();
    seen.add(id);
    const mediaId = rawMediaId(item.mediaId);
    const alt = text(item.alt, VISION_MISSION_LIMITS.alt);
    missions.push({
      id,
      title: text(item.title, VISION_MISSION_LIMITS.missionTitle),
      figure: text(item.figure, VISION_MISSION_LIMITS.figure),
      caption: text(item.caption, VISION_MISSION_LIMITS.caption),
      ...(mediaId ? { mediaId } : {}),
      ...(mediaId && alt ? { alt } : {}),
    });
  }

  return {
    vision: text(source.vision, VISION_MISSION_LIMITS.vision),
    emphasis: text(source.emphasis, VISION_MISSION_LIMITS.emphasis),
    missions,
  };
}

/** ID media dari semua misi (untuk `validateLayoutMedia`). Tanpa duplikat. */
export function collectVisionMissionMediaIds(props: unknown): string[] {
  if (!isRecord(props) || !Array.isArray(props.missions)) return [];
  const ids = new Set<string>();
  for (const m of props.missions) {
    if (isRecord(m)) {
      const id = rawMediaId(m.mediaId);
      if (id) ids.add(id);
    }
  }
  return [...ids];
}

/** Mengisi `missions[n].media` dari peta media yang sudah dimuat. Props asli tidak diubah. */
export function attachVisionMissionMedia<M>(
  props: Rec,
  findMedia: (id: string) => M | null | undefined,
): Rec {
  if (!Array.isArray(props.missions)) return props;
  return {
    ...props,
    missions: props.missions.map((m) => {
      if (!isRecord(m)) return m;
      const id = rawMediaId(m.mediaId);
      return { ...m, media: id ? (findMedia(id) ?? null) : null };
    }),
  };
}

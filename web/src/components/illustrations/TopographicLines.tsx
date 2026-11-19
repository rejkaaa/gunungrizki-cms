/**
 * Garis kontur topografi, dibangkitkan dari sebuah seed (marching squares pada derau nilai).
 *
 * Setiap produk mendapat figur kontur unik dari ID atau slug-nya.
 * Hasilnya SVG murni (tanpa gambar, tanpa pustaka), identik di server dan di browser.
 *
 * Pemakaian:
 *   <TopographicLines seed={product.slug} />                  // figur kartu produk (14:9)
 *   <TopographicLines seed={4127} variant="field" />          // bidang lebar untuk latar Lokasi
 *
 * Gaya garis kontur dipakai bersama pada halaman produk dan artikel.
 */

export type TopographicVariant = "figure" | "field";

type Preset = {
  w: number;
  h: number;
  cols: number;
  rows: number;
  scale: number;
  levels: number[];
};

const range = (start: number, step: number, count: number) =>
  Array.from({ length: count }, (_, i) => start + step * i);

const PRESETS: Record<TopographicVariant, Preset> = {
  // Figur kartu produk: rasio 14:9, 9 tingkat.
  figure: { w: 280, h: 180, cols: 28, rows: 18, scale: 3.1, levels: range(0.3, 0.045, 9) },
  // Bidang lebar latar Lokasi: 20 tingkat, lebih rapat.
  field: { w: 1200, h: 720, cols: 96, rows: 58, scale: 2.5, levels: range(0.24, 0.026, 20) },
};

/** Ubah teks (ID/slug) menjadi seed bilangan bulat yang stabil. */
export function seedFromString(text: string): number {
  let n = 7;
  for (const ch of text) n = (n * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(n) % 9973;
}

// ---- derau nilai (value noise) ----
function hash(x: number, y: number, seed: number): number {
  let n = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  n = ((n ^ (n >>> 13)) * 1274126177) | 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

function valueNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const a = hash(xi, yi, seed);
  const b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed);
  const d = hash(xi + 1, yi + 1, seed);
  const u = smooth(xf);
  const v = smooth(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number, seed: number): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let octave = 0; octave < 4; octave++) {
    sum += amp * valueNoise(x * freq, y * freq, seed + octave * 17);
    freq *= 2;
    amp *= 0.5;
  }
  return sum / 0.9375;
}

type Contour = { d: string; index: boolean };

const round1 = (n: number) => Math.round(n * 10) / 10;

function buildContours(preset: Preset, seed: number): Contour[] {
  const { w, h, cols, rows, scale, levels } = preset;

  // Medan ketinggian pada grid (cols+1) × (rows+1).
  const field: number[][] = [];
  for (let j = 0; j <= rows; j++) {
    const row: number[] = [];
    for (let i = 0; i <= cols; i++) {
      row.push(fbm((i / cols) * scale, (j / rows) * scale * (h / w), seed));
    }
    field.push(row);
  }

  const sx = w / cols;
  const sy = h / rows;
  const result: Contour[] = [];

  levels.forEach((level, levelIndex) => {
    let d = "";
    const segment = (p: [number, number], q: [number, number]) => {
      d += `M${round1(p[0])} ${round1(p[1])}L${round1(q[0])} ${round1(q[1])}`;
    };

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const tl = field[j][i];
        const tr = field[j][i + 1];
        const br = field[j + 1][i + 1];
        const bl = field[j + 1][i];
        const code = (tl > level ? 8 : 0) | (tr > level ? 4 : 0) | (br > level ? 2 : 0) | (bl > level ? 1 : 0);
        if (code === 0 || code === 15) continue;

        const t = (v0: number, v1: number) => (level - v0) / (v1 - v0);
        const top: [number, number] = [(i + t(tl, tr)) * sx, j * sy];
        const right: [number, number] = [(i + 1) * sx, (j + t(tr, br)) * sy];
        const bottom: [number, number] = [(i + t(bl, br)) * sx, (j + 1) * sy];
        const left: [number, number] = [i * sx, (j + t(tl, bl)) * sy];

        switch (code) {
          case 1:
          case 14:
            segment(left, bottom);
            break;
          case 2:
          case 13:
            segment(bottom, right);
            break;
          case 3:
          case 12:
            segment(left, right);
            break;
          case 4:
          case 11:
            segment(top, right);
            break;
          case 5:
            segment(left, top);
            segment(bottom, right);
            break;
          case 6:
          case 9:
            segment(top, bottom);
            break;
          case 7:
          case 8:
            segment(left, top);
            break;
          case 10:
            segment(left, bottom);
            segment(top, right);
            break;
        }
      }
    }

    // Seperti peta topografi: setiap garis ke-5 (mulai dari ke-3) adalah garis indeks yang lebih tebal.
    if (d) result.push({ d, index: levelIndex % 5 === 2 });
  });

  return result;
}

// Hasil di-cache per (varian, seed) agar render ulang di klien tidak menghitung lagi.
const cache = new Map<string, Contour[]>();
const CACHE_LIMIT = 200;

function getContours(variant: TopographicVariant, seed: string | number): Contour[] {
  const numericSeed = typeof seed === "number" ? seed : seedFromString(seed);
  const key = `${variant}:${numericSeed}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const computed = buildContours(PRESETS[variant], numericSeed);
  if (cache.size >= CACHE_LIMIT) cache.clear();
  cache.set(key, computed);
  return computed;
}

type TopographicLinesProps = {
  /** ID/slug (teks) atau bilangan. Seed yang sama selalu menghasilkan garis yang sama. */
  seed: string | number;
  variant?: TopographicVariant;
  /** Kelas opsional untuk menyesuaikan gaya SVG. */
  className?: string;
};

export default function TopographicLines({ seed, variant = "figure", className }: TopographicLinesProps) {
  const preset = PRESETS[variant];
  const paths = getContours(variant, seed);

  return (
    <svg
      className={className ?? (variant === "figure" ? "gr-contour" : undefined)}
      viewBox={`0 0 ${preset.w} ${preset.h}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      {paths.map((path, index) => (
        <path key={index} d={path.d} className={path.index ? "ix" : undefined} />
      ))}
    </svg>
  );
}

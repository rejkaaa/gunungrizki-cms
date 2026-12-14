import { NextResponse, type NextRequest } from "next/server";

const API_URL = process.env.API_URL ?? "http://localhost:3000/api";
const CACHE_MS = 60_000;

/**
 * Tujuan hanya boleh alamat di situs ini. "//host" dan "/\\host" dibaca browser sebagai
 * domain lain, jadi data seperti itu (misalnya dari baris lama di database) diabaikan.
 */
function safeTarget(target: string, request: NextRequest): URL | null {
  if (!target.startsWith("/") || target.startsWith("//") || target.includes("\\")) return null;
  try {
    const url = new URL(target, request.nextUrl.origin);
    return url.origin === request.nextUrl.origin ? url : null;
  } catch {
    return null;
  }
}

type RedirectMap = Map<string, string>;

let cache: { at: number; map: RedirectMap } | null = null;

async function loadRedirects(): Promise<RedirectMap> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.map;
  try {
    const res = await fetch(`${API_URL}/redirects/public`, {
      cache: "no-store",
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const rows = (await res.json()) as { fromPath: string; toPath: string }[];
    cache = { at: Date.now(), map: new Map(rows.map((row) => [row.fromPath, row.toPath])) };
  } catch {
    // API tidak terjangkau: pakai daftar terakhir bila ada, jika tidak lewati pengalihan.
    cache = { at: Date.now(), map: cache?.map ?? new Map() };
  }
  return cache.map;
}

/**
 * Mengalihkan alamat lama (hasil perubahan slug atau pengalihan manual dari CMS)
 * ke alamat barunya dengan status 308 (permanen).
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const key = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const target = (await loadRedirects()).get(key);
  if (!target || target === key) return NextResponse.next();
  const url = safeTarget(target, request);
  if (!url) return NextResponse.next();
  if (!url.search) url.search = search;
  return NextResponse.redirect(url, 308);
}

export const config = {
  // Hanya alamat halaman; berkas statis, gambar dan rute internal tidak diperiksa.
  matcher: ["/((?!_next/|api/|favicon.ico|sitemap.xml|robots.txt|.*\\.[a-zA-Z0-9]+$).*)"],
};

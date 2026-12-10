import { NextResponse, type NextRequest } from "next/server";

const API_URL = process.env.API_URL ?? "http://localhost:3000/api";
const CACHE_MS = 60_000;

type RedirectMap = Map<string, string>;

let cache: { at: number; map: RedirectMap } | null = null;

async function loadRedirects(): Promise<RedirectMap> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.map;
  try {
    const res = await fetch(`${API_URL}/redirects/public`, { cache: "no-store" });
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
  return NextResponse.redirect(new URL(`${target}${search}`, request.url), 308);
}

export const config = {
  // Hanya alamat halaman; berkas statis, gambar dan rute internal tidak diperiksa.
  matcher: ["/((?!_next/|api/|favicon.ico|sitemap.xml|robots.txt|.*\\.[a-zA-Z0-9]+$).*)"],
};

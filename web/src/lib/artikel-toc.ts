export type Heading = { id: string; text: string };

const slugify = (t: string) =>
  t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const decode = (s: string) =>
  s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

/**
 * Menambahkan atribut id pada <h2> yang belum punya id dan mengumpulkan daftar isi.
 * Isi artikel tidak diubah selain atribut id tersebut. Untuk Server Component.
 */
export function withHeadingIds(html: string): { html: string; headings: Heading[] } {
  const used = new Set<string>();
  const headings: Heading[] = [];
  const out = html.replace(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/gi, (m, attrs: string, inner: string) => {
    const text = decode(inner.replace(/<[^>]*>/g, "")).trim();
    if (!text) return m;
    const existing = /\bid\s*=\s*["']([^"']+)["']/i.exec(attrs);
    const base = existing ? existing[1] : slugify(text) || "bagian";
    let id = base;
    let n = 2;
    while (used.has(id)) id = `${base}-${n++}`;
    used.add(id);
    headings.push({ id, text });
    return existing ? m : `<h2${attrs} id="${id}">${inner}</h2>`;
  });
  return { html: out, headings };
}

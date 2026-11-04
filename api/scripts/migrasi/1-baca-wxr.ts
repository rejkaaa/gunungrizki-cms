import { XMLParser } from 'fast-xml-parser';
import * as fs from 'fs/promises';
import * as path from 'path';
import type { ItemWp } from './types';

const DATA_DIR = path.join(process.cwd(), 'scripts', 'migrasi', 'data');

function bacaTeks(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value);
  }
  if (Array.isArray(value)) return bacaTeks(value[0]);
  if (typeof value === 'object') {
    const object = value as Record<string, unknown>;
    return bacaTeks(object.__cdata ?? object['#text'] ?? '');
  }
  return '';
}

function ambilKategori(value: unknown): string[] {
  const daftar = Array.isArray(value) ? value : value ? [value] : [];

  return daftar
    .map((item) => {
      if (typeof item === 'object' && item !== null) {
        const object = item as Record<string, unknown>;
        if (object['@_domain'] && object['@_domain'] !== 'category') {
          return '';
        }
      }
      return bacaTeks(item);
    })
    .map((item) => item.trim())
    .filter(Boolean);
}

function ambilMeta(value: unknown, key: string): string | undefined {
  const daftar = Array.isArray(value) ? value : value ? [value] : [];
  const meta = daftar.find((item) => {
    if (typeof item !== 'object' || item === null) return false;
    return bacaTeks((item as Record<string, unknown>)['wp:meta_key']) === key;
  });

  if (!meta || typeof meta !== 'object') return undefined;
  return bacaTeks((meta as Record<string, unknown>)['wp:meta_value']) || undefined;
}

async function main() {
  const xmlPath = path.join(DATA_DIR, 'export.xml');
  const xml = await fs.readFile(xmlPath, 'utf-8');

  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    cdataPropName: '__cdata',
  });

  const hasil = parser.parse(xml);
  const items = hasil.rss?.channel?.item ?? [];
  const daftar = Array.isArray(items) ? items : [items];

  const terurai: ItemWp[] = daftar.map((item: Record<string, unknown>) => ({
    wpId: bacaTeks(item['wp:post_id']),
    title: bacaTeks(item.title),
    slug: bacaTeks(item['wp:post_name']),
    content: bacaTeks(item['content:encoded']),
    excerpt: bacaTeks(item['excerpt:encoded']),
    status: bacaTeks(item['wp:status']),
    postDate: bacaTeks(item['wp:post_date']),
    postType: bacaTeks(item['wp:post_type']),
    categories: ambilKategori(item.category),
    attachmentUrl: bacaTeks(item['wp:attachment_url']) || undefined,
    thumbnailId: ambilMeta(item['wp:postmeta'], '_thumbnail_id'),
  }));

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(
    path.join(DATA_DIR, 'terurai.json'),
    JSON.stringify(terurai, null, 2),
  );

  const ringkas = terurai.reduce<Record<string, number>>((acc, item) => {
    acc[item.postType] = (acc[item.postType] ?? 0) + 1;
    return acc;
  }, {});

  console.log('Ditemukan:', ringkas);
  console.log(`Hasil disimpan ke ${path.join(DATA_DIR, 'terurai.json')}`);
}

main().catch((error) => {
  console.error('Gagal membaca WXR:', error);
  process.exitCode = 1;
});

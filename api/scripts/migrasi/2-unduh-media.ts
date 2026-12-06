import * as fs from 'fs/promises';
import * as path from 'path';
import { createHash } from 'crypto';
import type { ItemWp } from './types';

const DATA_DIR = path.join(process.cwd(), 'scripts', 'migrasi', 'data');
const DOWNLOAD_DIR = path.join(DATA_DIR, 'unduhan');

function ekstensi(url: string) {
  const pathname = new URL(url).pathname;
  const ext = path.extname(pathname).toLowerCase();
  return ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext)
    ? ext
    : '.bin';
}

async function sudahAda(file: string) {
  try {
    return (await fs.stat(file)).size > 0;
  } catch {
    return false;
  }
}

function jeda(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const sumber = JSON.parse(
    await fs.readFile(path.join(DATA_DIR, 'terurai.json'), 'utf-8'),
  ) as ItemWp[];

  const urls = [
    ...new Set(
      sumber
        .map((item) => item.attachmentUrl)
        .filter((url): url is string =>
          Boolean(url && /^https?:\/\//i.test(url)),
        ),
    ),
  ];

  await fs.mkdir(DOWNLOAD_DIR, { recursive: true });

  const hasil: Record<
    string,
    { file: string; status: 'ok' | 'gagal'; error?: string }
  > = {};

  for (const [index, url] of urls.entries()) {
    const nama = `${createHash('sha1').update(url).digest('hex')}${ekstensi(url)}`;
    const tujuan = path.join(DOWNLOAD_DIR, nama);

    try {
      if (await sudahAda(tujuan)) {
        hasil[url] = { file: nama, status: 'ok' };
        if ((index + 1) % 100 === 0)
          console.log(`[${index + 1}/${urls.length}] dilewati (sudah diunduh)`);
        continue;
      }
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const buffer = Buffer.from(await response.arrayBuffer());
      await fs.writeFile(tujuan, buffer);
      hasil[url] = { file: nama, status: 'ok' };
      console.log(`[${index + 1}/${urls.length}] OK ${url}`);
    } catch (error) {
      hasil[url] = {
        file: nama,
        status: 'gagal',
        error: error instanceof Error ? error.message : String(error),
      };
      console.warn(`[${index + 1}/${urls.length}] GAGAL ${url}`);
    }

    await jeda(300);
  }

  await fs.writeFile(
    path.join(DATA_DIR, 'media-unduhan.json'),
    JSON.stringify(hasil, null, 2),
  );
  console.log(`Selesai. ${urls.length} URL diproses.`);
}

main().catch((error) => {
  console.error('Gagal mengunduh media:', error);
  process.exitCode = 1;
});

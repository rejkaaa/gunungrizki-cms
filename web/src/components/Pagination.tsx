import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

type Props = {
  halaman: number;
  totalHalaman: number;
  basePath: string;
  query?: Record<string, string>;
};

export function Pagination({ halaman, totalHalaman, basePath, query }: Props) {
  if (totalHalaman <= 1) return null;

  function url(n: number) {
    const params = new URLSearchParams(query);
    if (n > 1) params.set('page', String(n));
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  // Tampilkan maksimal 5 nomor di sekitar halaman aktif
  const mulai = Math.max(1, Math.min(halaman - 2, totalHalaman - 4));
  const nomor = Array.from(
    { length: Math.min(5, totalHalaman) },
    (_, i) => mulai + i,
  );

  return (
    <nav
      className="mt-10 flex items-center justify-center gap-1"
      aria-label="Navigasi halaman"
    >
      {halaman > 1 && (
        <Link
          href={url(halaman - 1)}
          className="flex items-center gap-1 rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:border-sky-300 hover:text-sky-700"
          rel="prev"
        >
          <ChevronLeft size={16} />
          Sebelumnya
        </Link>
      )}

      {nomor[0] > 1 && (
        <>
          <Link href={url(1)} className="rounded-md px-3 py-2 text-sm text-slate-600 hover:bg-slate-100">
            1
          </Link>
          {nomor[0] > 2 && <span className="px-1 text-slate-400">…</span>}
        </>
      )}

      {nomor.map((n) => (
        <Link
          key={n}
          href={url(n)}
          aria-current={n === halaman ? 'page' : undefined}
          className={`rounded-md px-3 py-2 text-sm ${
            n === halaman
              ? 'bg-sky-700 font-medium text-white'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          {n}
        </Link>
      ))}

      {nomor[nomor.length - 1] < totalHalaman && (
        <>
          {nomor[nomor.length - 1] < totalHalaman - 1 && (
            <span className="px-1 text-slate-400">…</span>
          )}
          <Link
            href={url(totalHalaman)}
            className="rounded-md px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
          >
            {totalHalaman}
          </Link>
        </>
      )}

      {halaman < totalHalaman && (
        <Link
          href={url(halaman + 1)}
          className="flex items-center gap-1 rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:border-sky-300 hover:text-sky-700"
          rel="next"
        >
          Berikutnya
          <ChevronRight size={16} />
        </Link>
      )}
    </nav>
  );
}
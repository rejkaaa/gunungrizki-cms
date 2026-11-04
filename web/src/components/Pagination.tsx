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
      className="mt-12 flex flex-wrap items-center justify-center gap-1"
      aria-label="Navigasi halaman"
    >
      {halaman > 1 && (
        <Link
          href={url(halaman - 1)}
          className="flex items-center gap-1 border border-[#c8d0cb] px-3 py-2 text-xs text-kabut transition-colors hover:border-oranye-tombol hover:text-oranye-tombol"
          rel="prev"
        >
          <ChevronLeft size={16} />
          Sebelumnya
        </Link>
      )}

      {nomor[0] > 1 && (
        <>
          <Link href={url(1)} className="px-3 py-2 text-sm text-kabut hover:text-oranye-tombol">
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
          className={`border-b px-3 py-2 text-sm ${
            n === halaman
              ? 'border-oranye-tombol font-medium text-basalt'
              : 'border-transparent text-kabut hover:text-basalt'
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
            className="px-3 py-2 text-sm text-kabut hover:text-oranye-tombol"
          >
            {totalHalaman}
          </Link>
        </>
      )}

      {halaman < totalHalaman && (
        <Link
          href={url(halaman + 1)}
          className="flex items-center gap-1 border border-[#c8d0cb] px-3 py-2 text-xs text-kabut transition-colors hover:border-oranye-tombol hover:text-oranye-tombol"
          rel="next"
        >
          Berikutnya
          <ChevronRight size={16} />
        </Link>
      )}
    </nav>
  );
}

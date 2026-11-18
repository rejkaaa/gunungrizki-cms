import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import s from "./Arsip.module.css";

type Props = { page: number; totalPages: number; basePath: string; query?: Record<string, string> };

/** Pagination berbasis tautan; hingga lima nomor di sekitar halaman aktif dan membawa query (mis. q). */
export default function ArsipPagination({ page, totalPages, basePath, query }: Props) {
  if (totalPages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams(query);
    if (p > 1) sp.set("page", String(p));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const end = Math.min(totalPages, start + 4);
  const nums = Array.from({ length: end - start + 1 }, (_, k) => start + k);

  return (
    <nav className={s.pg} aria-label="Halaman artikel">
      {page > 1 ? (
        <Link href={href(page - 1)} className={s.pgBtn} aria-label="Halaman sebelumnya" rel="prev">
          <ChevronLeft size={18} aria-hidden="true" />
        </Link>
      ) : (
        <span className={`${s.pgBtn} ${s.pgOff}`} aria-hidden="true"><ChevronLeft size={18} /></span>
      )}
      {nums.map((n) => (
        <Link key={n} href={href(n)} className={`${s.pgBtn} ${n === page ? s.pgOn : ""}`} aria-current={n === page ? "page" : undefined}>
          {n}
        </Link>
      ))}
      {page < totalPages ? (
        <Link href={href(page + 1)} className={s.pgBtn} aria-label="Halaman berikutnya" rel="next">
          <ChevronRight size={18} aria-hidden="true" />
        </Link>
      ) : (
        <span className={`${s.pgBtn} ${s.pgOff}`} aria-hidden="true"><ChevronRight size={18} /></span>
      )}
    </nav>
  );
}

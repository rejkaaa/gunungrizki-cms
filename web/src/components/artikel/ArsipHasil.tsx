import type { Post } from "@/lib/api";
import { STATUS_TEXT } from "@/lib/arsip";
import ArsipCard from "./ArsipCard";
import ArsipPagination from "./ArsipPagination";
import s from "./Arsip.module.css";

type Result = { data: Post[]; meta: { page: number; limit: number; total: number; totalPages: number } } | null;
type Props = { result: Result; q?: string; kind: "semua" | "kategori"; basePath: string; query?: Record<string, string> };

/** Tiga keadaan: gagal dimuat (null), kosong, dan hasil. Halaman 1 tanpa pencarian memakai tata letak bento. */
export default function ArsipHasil({ result, q, kind, basePath, query }: Props) {
  if (result === null) {
    return <p className={s.status} role="alert">{STATUS_TEXT.error}</p>;
  }
  if (result.data.length === 0) {
    return (
      <p className={s.status} role="status">
        {q ? STATUS_TEXT.emptySearch(q) : kind === "kategori" ? STATUS_TEXT.emptyCategory : STATUS_TEXT.empty}
      </p>
    );
  }

  const bento = !q && result.meta.page === 1;
  const head = bento ? result.data.slice(0, 4) : [];
  const rest = bento ? result.data.slice(4) : result.data;
  const kinds = ["f", "s", "s", "w"] as const;

  return (
    <>
      <p className={s.note} role="status">
        {result.meta.total} artikel{q ? ` untuk “${q}”` : ""}
      </p>
      {head.length > 0 && (
        <div className={`${s.bento} ${head.length < 3 ? s.few : ""}`}>
          {head.map((p, i) => (
            <ArsipCard key={p.id} post={p} variant={kinds[i]} index={i} />
          ))}
        </div>
      )}
      {rest.length > 0 && (
        <div className={s.grid} style={head.length > 0 ? { marginTop: "1.5rem" } : undefined}>
          {rest.map((p, i) => (
            <ArsipCard key={p.id} post={p} variant="g" index={i + head.length} />
          ))}
        </div>
      )}
      <ArsipPagination page={result.meta.page} totalPages={result.meta.totalPages} basePath={basePath} query={query} />
    </>
  );
}

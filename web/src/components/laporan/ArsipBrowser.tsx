"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import DocCard from "./DocCard";
import RecentCard from "./RecentCard";
import ShelfSection from "./ShelfSection";
import YearNav from "./YearNav";
import { KATEGORI, labelKategori, yearId, type ArsipDoc, type ArsipGroup } from "@/lib/laporan";
import s from "./Laporan.module.css";

type Props = { groups: ArsipGroup[]; recent: { doc: ArsipDoc; year: number } | null };

/** Kartu Terbaru, pencarian judul, filter kategori, penggeser tahun, dan rak arsip. */
export default function ArsipBrowser({ groups, recent }: Props) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");

  const cats = useMemo(() => {
    const present = new Set(groups.flatMap((g) => g.docs.map((d) => d.category)));
    const known = Object.keys(KATEGORI).filter((k) => present.has(k));
    return [...known, ...[...present].filter((k) => !(k in KATEGORI))];
  }, [groups]);

  const query = q.trim().toLowerCase();
  const shown = useMemo(
    () =>
      groups
        .map((g) => ({
          year: g.year,
          docs: g.docs.filter(
            (d) => (!cat || d.category === cat) && (!query || d.title.toLowerCase().includes(query)),
          ),
        }))
        .filter((g) => g.docs.length > 0),
    [groups, cat, query],
  );
  const years = useMemo(
    () => shown.map((g) => ({ id: yearId(g.year), label: String(g.year), count: g.docs.length })),
    [shown],
  );

  return (
    <>
      {recent ? <RecentCard doc={recent.doc} /> : null}

      <div className={s.ctl}>
        <div className={s.sr}>
          <label htmlFor="cari-laporan" className="sr-only">Cari laporan</label>
          <Search size={18} aria-hidden="true" />
          <input
            id="cari-laporan"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari judul laporan"
            autoComplete="off"
          />
        </div>
        {cats.length > 1 ? (
          <div className={s.chips} role="group" aria-label="Kategori laporan">
            <button type="button" className={s.chip} aria-pressed={cat === ""} onClick={() => setCat("")}>
              Semua
            </button>
            {cats.map((c) => (
              <button key={c} type="button" className={s.chip} aria-pressed={cat === c} onClick={() => setCat(c)}>
                {labelKategori(c)}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {shown.length === 0 ? (
        <div className={s.none} role="status">
          <p>Tidak ada laporan yang cocok dengan pencarian Anda.</p>
          <button
            type="button"
            className={s.reset}
            onClick={() => {
              setQ("");
              setCat("");
            }}
          >
            Atur ulang
          </button>
        </div>
      ) : (
        <>
          <YearNav years={years} />
          {shown.map((g) => (
            <ShelfSection key={g.year} id={yearId(g.year)} year={g.year} count={g.docs.length}>
              {g.docs.map((d, i) => (
                <DocCard key={d.id} doc={d} year={g.year} index={i} />
              ))}
            </ShelfSection>
          ))}
        </>
      )}
    </>
  );
}

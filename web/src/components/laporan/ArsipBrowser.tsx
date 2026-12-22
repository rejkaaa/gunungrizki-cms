"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import type {
  ArsipGroup,
  PublishedDocumentArchive,
  PublishedDocumentArchiveGroup,
  PublicDocumentSummary,
} from "@/lib/laporan-types";
import {
  fetchPublishedDocumentArchive,
  fetchPublishedDocumentPage,
  toArsipDoc,
  yearId,
} from "@/lib/laporan";
import DocCard from "./DocCard";
import RecentCard from "./RecentCard";
import ShelfSection from "./ShelfSection";
import YearNav from "./YearNav";
import s from "./Laporan.module.css";

const PAGE_SIZE = 12;

type SearchState = {
  docs: PublicDocumentSummary[];
  page: number;
  total: number;
  totalPages: number;
  loading: boolean;
  error: boolean;
};

const toGroup = (group: PublishedDocumentArchiveGroup): ArsipGroup => ({
  year: group.year,
  docs: group.documents.map(toArsipDoc),
  total: group.total,
  page: group.page,
  totalPages: group.totalPages,
});

function groupDocuments(documents: PublicDocumentSummary[]) {
  const grouped = new Map<number, PublicDocumentSummary[]>();
  for (const document of documents) {
    const current = grouped.get(document.year) ?? [];
    current.push(document);
    grouped.set(document.year, current);
  }
  return [...grouped.entries()]
    .sort(([yearA], [yearB]) => yearB - yearA)
    .map(([year, docs]) => ({ year, docs: docs.map(toArsipDoc) }));
}

/** Empat tahun terbaru tampil langsung; arsip dan hasil pencarian diambil per halaman. */
export default function ArsipBrowser({
  initial,
}: {
  initial: PublishedDocumentArchive | null;
}) {
  const [archive, setArchive] = useState(initial);
  const [latestGroups, setLatestGroups] = useState<ArsipGroup[]>(
    () => initial?.groups.map(toGroup) ?? [],
  );
  const [q, setQ] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [searchRefresh, setSearchRefresh] = useState(0);
  const [search, setSearch] = useState<SearchState>({
    docs: [],
    page: 0,
    total: 0,
    totalPages: 0,
    loading: false,
    error: false,
  });
  const [archiveLoading, setArchiveLoading] = useState(initial === null);
  const [archiveError, setArchiveError] = useState(false);
  const [latestLoadingYear, setLatestLoadingYear] = useState<number | null>(null);
  const [selectedArchiveYear, setSelectedArchiveYear] = useState<number | null>(null);
  const [archiveGroups, setArchiveGroups] = useState<Record<number, ArsipGroup>>({});
  const [archiveLoadingYear, setArchiveLoadingYear] = useState<number | null>(null);
  const [archivePageError, setArchivePageError] = useState<number | null>(null);
  const archiveAbort = useRef<AbortController | null>(null);
  const searchMoreAbort = useRef<AbortController | null>(null);
  const searchKeyRef = useRef("");

  const query = q.trim();
  const filtering = Boolean(query || categoryId);
  const years = archive?.years ?? [];
  const categories = archive?.categories ?? [];
  const recent = archive?.recent ? toArsipDoc(archive.recent) : null;
  const olderYears = years.slice(4);
  const selectedArchiveGroup = selectedArchiveYear
    ? archiveGroups[selectedArchiveYear] ?? null
    : null;

  const retryArchive = useCallback(async (signal?: AbortSignal) => {
    setArchiveLoading(true);
    setArchiveError(false);
    try {
      const data = await fetchPublishedDocumentArchive(signal);
      if (signal?.aborted) return;
      setArchive(data);
      setLatestGroups(data.groups.map(toGroup));
    } catch {
      if (!signal?.aborted) setArchiveError(true);
    } finally {
      if (!signal?.aborted) setArchiveLoading(false);
    }
  }, []);

  useEffect(() => {
    if (archive) return;
    const controller = new AbortController();
    void retryArchive(controller.signal);
    return () => controller.abort();
  }, [archive, retryArchive]);

  useEffect(() => {
    const key = `${categoryId}|${query}`;
    searchKeyRef.current = key;
    searchMoreAbort.current?.abort();

    if (!filtering) {
      setSearch({
        docs: [],
        page: 0,
        total: 0,
        totalPages: 0,
        loading: false,
        error: false,
      });
      return;
    }

    const controller = new AbortController();
    setSearch({
      docs: [],
      page: 0,
      total: 0,
      totalPages: 0,
      loading: true,
      error: false,
    });
    const timeout = window.setTimeout(async () => {
      try {
        const response = await fetchPublishedDocumentPage(
          { q: query, categoryId, page: 1, limit: PAGE_SIZE },
          controller.signal,
        );
        if (controller.signal.aborted || searchKeyRef.current !== key) return;
        setSearch({
          docs: response.data,
          page: response.meta.page,
          total: response.meta.total,
          totalPages: response.meta.totalPages,
          loading: false,
          error: false,
        });
      } catch {
        if (controller.signal.aborted || searchKeyRef.current !== key) return;
        setSearch((current) => ({ ...current, loading: false, error: true }));
      }
    }, query ? 250 : 0);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [categoryId, filtering, query, searchRefresh]);

  useEffect(
    () => () => {
      archiveAbort.current?.abort();
      searchMoreAbort.current?.abort();
    },
    [],
  );

  const visibleBrowseYears = useMemo(
    () => [
      ...latestGroups.map((group) => ({
        id: yearId(group.year),
        label: String(group.year),
        count: group.total,
      })),
      ...(selectedArchiveGroup
        ? [{
            id: yearId(selectedArchiveGroup.year),
            label: String(selectedArchiveGroup.year),
            count: selectedArchiveGroup.total,
          }]
        : []),
    ],
    [latestGroups, selectedArchiveGroup],
  );

  const searchGroups = useMemo(() => groupDocuments(search.docs), [search.docs]);
  const visibleSearchYears = useMemo(
    () => searchGroups.map(({ year }) => ({ id: yearId(year), label: String(year) })),
    [searchGroups],
  );

  const loadLatestMore = async (group: ArsipGroup) => {
    if (latestLoadingYear !== null || group.page >= group.totalPages) return;
    setLatestLoadingYear(group.year);
    try {
      const response = await fetchPublishedDocumentPage({
        year: group.year,
        page: group.page + 1,
        limit: PAGE_SIZE,
      });
      setLatestGroups((current) =>
        current.map((item) =>
          item.year === group.year
            ? {
                ...item,
                docs: [...item.docs, ...response.data.map(toArsipDoc)],
                page: response.meta.page,
                total: response.meta.total,
                totalPages: response.meta.totalPages,
              }
            : item,
        ),
      );
    } catch {
      // Halaman saat ini tetap terlihat; tombol bisa dicoba lagi.
    } finally {
      setLatestLoadingYear(null);
    }
  };

  const selectArchiveYear = async (year: number) => {
    setSelectedArchiveYear(year);
    if (archiveGroups[year]) return;

    archiveAbort.current?.abort();
    const controller = new AbortController();
    archiveAbort.current = controller;
    setArchivePageError(null);
    setArchiveLoadingYear(year);
    try {
      const response = await fetchPublishedDocumentPage(
        { year, page: 1, limit: PAGE_SIZE },
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setArchiveGroups((current) => ({
        ...current,
        [year]: {
          year,
          docs: response.data.map(toArsipDoc),
          total: response.meta.total,
          page: response.meta.page,
          totalPages: response.meta.totalPages,
        },
      }));
    } catch {
      if (!controller.signal.aborted) setArchivePageError(year);
    } finally {
      if (!controller.signal.aborted) setArchiveLoadingYear(null);
    }
  };

  const loadArchiveMore = async (group: ArsipGroup) => {
    if (archiveLoadingYear !== null || group.page >= group.totalPages) return;
    setArchiveLoadingYear(group.year);
    try {
      const response = await fetchPublishedDocumentPage({
        year: group.year,
        page: group.page + 1,
        limit: PAGE_SIZE,
      });
      setArchiveGroups((current) => ({
        ...current,
        [group.year]: {
          ...group,
          docs: [...group.docs, ...response.data.map(toArsipDoc)],
          page: response.meta.page,
          total: response.meta.total,
          totalPages: response.meta.totalPages,
        },
      }));
    } catch {
      // Tetap tampilkan halaman yang sudah berhasil dimuat; tombol bisa dicoba lagi.
    } finally {
      setArchiveLoadingYear(null);
    }
  };

  const loadSearchMore = async () => {
    if (search.loading || search.page >= search.totalPages) return;
    const key = `${categoryId}|${query}`;
    const controller = new AbortController();
    searchMoreAbort.current?.abort();
    searchMoreAbort.current = controller;
    setSearch((current) => ({ ...current, loading: true, error: false }));
    try {
      const response = await fetchPublishedDocumentPage(
        { q: query, categoryId, page: search.page + 1, limit: PAGE_SIZE },
        controller.signal,
      );
      if (controller.signal.aborted || searchKeyRef.current !== key) return;
      setSearch((current) => ({
        ...current,
        docs: [...current.docs, ...response.data],
        page: response.meta.page,
        total: response.meta.total,
        totalPages: response.meta.totalPages,
        loading: false,
      }));
    } catch {
      if (!controller.signal.aborted && searchKeyRef.current === key) {
        setSearch((current) => ({ ...current, loading: false, error: true }));
      }
    }
  };

  const resetFilters = () => {
    setQ("");
    setCategoryId("");
  };

  if (!archive && archiveLoading) {
    return <p className={s.feedback} role="status">Memuat laporan…</p>;
  }

  if (!archive) {
    return (
      <div className={s.none} role="status">
        <p>{archiveError ? "Laporan belum dapat dimuat." : "Belum ada laporan yang dipublikasikan."}</p>
        {archiveError ? (
          <button type="button" className={s.reset} onClick={() => void retryArchive()}>
            Coba lagi
          </button>
        ) : null}
      </div>
    );
  }

  if (years.length === 0) {
    return <p className={s.empty}>Belum ada laporan yang dipublikasikan.</p>;
  }

  return (
    <>
      {!filtering && recent ? <RecentCard doc={recent} /> : null}

      <div className={s.ctl}>
        <div className={s.sr}>
          <label htmlFor="cari-laporan" className="sr-only">Cari laporan</label>
          <Search size={18} aria-hidden="true" />
          <input
            id="cari-laporan"
            type="search"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Cari judul laporan"
            autoComplete="off"
          />
        </div>
        {categories.length > 1 ? (
          <div className={s.chips} role="group" aria-label="Kategori laporan" data-lenis-prevent>
            <button
              type="button"
              className={s.chip}
              aria-pressed={categoryId === ""}
              onClick={() => setCategoryId("")}
            >
              Semua
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                className={s.chip}
                aria-pressed={categoryId === category.id}
                onClick={() => setCategoryId(category.id)}
              >
                {category.name}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {filtering ? (
        <>
          {search.error ? (
            <div className={s.none} role="alert">
              <p>Hasil laporan gagal dimuat.</p>
              <button type="button" className={s.reset} onClick={() => setSearchRefresh((value) => value + 1)}>
                Coba lagi
              </button>
            </div>
          ) : null}
          {search.loading && search.docs.length === 0 ? (
            <p className={s.feedback} role="status">Mencari laporan…</p>
          ) : null}
          {!search.loading && !search.error && search.docs.length === 0 ? (
            <div className={s.none} role="status">
              <p>Tidak ada laporan yang cocok dengan pencarian Anda.</p>
              <button type="button" className={s.reset} onClick={resetFilters}>Atur ulang</button>
            </div>
          ) : null}
          {searchGroups.length > 0 ? (
            <YearNav years={visibleSearchYears} />
          ) : null}
          {searchGroups.map((group) => (
            <ShelfSection
              key={group.year}
              id={yearId(group.year)}
              year={group.year}
              count={group.docs.length}
            >
              {group.docs.map((doc, index) => (
                <DocCard key={doc.id} doc={doc} year={group.year} index={index} />
              ))}
            </ShelfSection>
          ))}
          {search.docs.length > 0 && search.page < search.totalPages ? (
            <div className={s.pager}>
              <button type="button" className={s.loadMore} onClick={() => void loadSearchMore()} disabled={search.loading}>
                {search.loading ? "Memuat…" : `Muat lagi · ${Math.max(0, search.total - search.docs.length)} tersisa`}
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <>
          <YearNav years={visibleBrowseYears} />
          {latestGroups.map((group) => (
            <div key={group.year}>
              <ShelfSection id={yearId(group.year)} year={group.year} count={group.total}>
                {group.docs.map((doc, index) => (
                  <DocCard key={doc.id} doc={doc} year={group.year} index={index} />
                ))}
              </ShelfSection>
              {group.page < group.totalPages ? (
                <div className={s.pager}>
                  <button
                    type="button"
                    className={s.loadMore}
                    onClick={() => void loadLatestMore(group)}
                    disabled={latestLoadingYear !== null}
                  >
                    {latestLoadingYear === group.year ? "Memuat…" : `Muat dokumen ${group.year} berikutnya`}
                  </button>
                </div>
              ) : null}
            </div>
          ))}

          {olderYears.length > 0 ? (
            <details className={s.archiveYears}>
              <summary>Arsip sebelumnya · {olderYears.length} tahun</summary>
              <div className={s.archiveYearList}>
                {olderYears.map(({ year, count }) => (
                  <button
                    key={year}
                    type="button"
                    className={s.archiveYearButton}
                    aria-pressed={selectedArchiveYear === year}
                    onClick={() => void selectArchiveYear(year)}
                  >
                    <span>{year}</span><span>{count} dokumen</span>
                  </button>
                ))}
              </div>
            </details>
          ) : null}

          {archiveLoadingYear && archiveLoadingYear === selectedArchiveYear ? (
            <p className={s.feedback} role="status">Memuat arsip {selectedArchiveYear}…</p>
          ) : null}
          {archivePageError === selectedArchiveYear ? (
            <p className={s.feedback} role="alert">Arsip {selectedArchiveYear} gagal dimuat. Pilih tahunnya lagi untuk mencoba ulang.</p>
          ) : null}
          {selectedArchiveGroup ? (
            <div>
              <ShelfSection
                id={yearId(selectedArchiveGroup.year)}
                year={selectedArchiveGroup.year}
                count={selectedArchiveGroup.total}
              >
                {selectedArchiveGroup.docs.map((doc, index) => (
                  <DocCard key={doc.id} doc={doc} year={selectedArchiveGroup.year} index={index} />
                ))}
              </ShelfSection>
              {selectedArchiveGroup.page < selectedArchiveGroup.totalPages ? (
                <div className={s.pager}>
                  <button
                    type="button"
                    className={s.loadMore}
                    onClick={() => void loadArchiveMore(selectedArchiveGroup)}
                    disabled={archiveLoadingYear !== null}
                  >
                    {archiveLoadingYear === selectedArchiveGroup.year ? "Memuat…" : `Muat dokumen ${selectedArchiveGroup.year} berikutnya`}
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </>
  );
}

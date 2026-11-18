import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  FileText,
  Image as ImageIcon,
  LoaderCircle,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useCategories } from "@/features/categories/useCategories";
import {
  useBulkPostAction,
  usePosts,
  useTrashPosts,
  type Post,
} from "@/features/posts/usePosts";
import { mediaUrl } from "@/features/media/useMedia";
import { getApiErrorMessage } from "@/lib/api";
import { CategoryManagementPanel } from "@/routes/categories/CategoryListPage";
import s from "./PostListPage.module.css";

type View = "ALL" | "PUBLISHED" | "DRAFT" | "SCHEDULED" | "TRASH";

const TABS: { id: View; label: string }[] = [
  { id: "ALL", label: "Semua" },
  { id: "PUBLISHED", label: "Terbit" },
  { id: "DRAFT", label: "Draf" },
  { id: "SCHEDULED", label: "Terjadwal" },
  { id: "TRASH", label: "Sampah" },
];

function formatTanggal(value?: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function formatJadwal(value?: string | null) {
  if (!value) return "";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function rowStatus(post: Post, view: View) {
  if (view === "TRASH") return { label: "Sampah", className: s.statusTrash };
  if (post.workingDraft?.scheduledAt) {
    return {
      label: post.status === "PUBLISHED" ? "Pembaruan terjadwal" : "Terjadwal",
      className: s.statusScheduled,
    };
  }
  if (post.status === "PUBLISHED") return { label: "Terbit", className: s.statusPublished };
  return { label: "Draf", className: s.statusDraft };
}

export function PostListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const section = searchParams.get("tab") === "kategori" ? "CATEGORIES" : "ARTICLES";
  const [view, setView] = useState<View>("ALL");
  const [page, setPage] = useState(1);
  const [categoryId, setCategoryId] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const { data: categories } = useCategories();
  const postsQuery = usePosts(
    page,
    categoryId,
    query,
    view === "TRASH" ? "ALL" : view,
    section === "ARTICLES" && view !== "TRASH",
  );
  const trashQuery = useTrashPosts(
    page,
    categoryId,
    query,
    section === "ARTICLES" && view === "TRASH",
  );
  const bulkAction = useBulkPostAction();

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const activeQuery = view === "TRASH" ? trashQuery : postsQuery;
  const data = view === "TRASH" ? trashQuery.data : postsQuery.data;
  const items = data?.data ?? [];
  const total = data?.meta.total ?? 0;
  const totalPages = data?.meta.totalPages ?? 0;
  const counts = postsQuery.data?.meta.counts;
  const selectedRows = useMemo(
    () => items.filter((post) => selected.includes(post.id)),
    [items, selected],
  );
  const hasPublishable = selectedRows.some(
    (post) => post.status === "DRAFT" || Boolean(post.workingDraft),
  );

  function switchSection(next: "ARTICLES" | "CATEGORIES") {
    const nextParams = new URLSearchParams(searchParams);
    if (next === "CATEGORIES") nextParams.set("tab", "kategori");
    else nextParams.delete("tab");
    setSearchParams(nextParams);
  }

  useEffect(() => {
    setSelected([]);
  }, [view, page, categoryId, query]);

  function switchView(next: View) {
    setView(next);
    setPage(1);
    setSelected([]);
  }

  function toggleAll(checked: boolean) {
    setSelected(checked ? items.map((post) => post.id) : []);
  }

  function toggleOne(id: string, checked: boolean) {
    setSelected((current) =>
      checked ? [...new Set([...current, id])] : current.filter((item) => item !== id),
    );
  }

  async function runBulk(action: "PUBLISH" | "TRASH" | "RESTORE") {
    try {
      const result = await bulkAction.mutateAsync({ ids: selected, action });
      const label = action === "PUBLISH" ? "diterbitkan" : action === "TRASH" ? "dipindahkan ke sampah" : "dipulihkan";
      toast.success(`${result.updated} artikel ${label}`);
      setSelected([]);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function runOne(id: string, action: "TRASH" | "RESTORE") {
    try {
      await bulkAction.mutateAsync({ ids: [id], action });
      toast.success(action === "RESTORE" ? "Artikel dipulihkan" : "Artikel dipindahkan ke sampah");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  const error = activeQuery.isError ? getApiErrorMessage(activeQuery.error) : null;

  return (
    <div className={s.page} data-ui="article-list">
      <section className={s.sheet} aria-labelledby="article-list-title">
        <header className={s.header}>
          <div>
            <h1 id="article-list-title" className={s.title}>Artikel</h1>
            <p className={s.subtitle}>
              {section === "ARTICLES"
                ? "Kelola artikel, draf bersama, dan jadwal terbit."
                : "Atur kategori yang digunakan untuk mengelompokkan artikel."}
            </p>
          </div>
          {section === "ARTICLES" && (
            <Link to="/artikel/baru" className={s.primary}>
              <Plus size={16} aria-hidden="true" />
              Tulis artikel
            </Link>
          )}
        </header>

        <nav className={s.sectionTabs} aria-label="Bagian artikel">
          <button
            type="button"
            aria-pressed={section === "ARTICLES"}
            className={s.sectionTab}
            onClick={() => switchSection("ARTICLES")}
          >
            Artikel
          </button>
          <button
            type="button"
            aria-pressed={section === "CATEGORIES"}
            className={s.sectionTab}
            onClick={() => switchSection("CATEGORIES")}
          >
            Kategori
            {categories && <span className={s.tabCount}>{categories.length}</span>}
          </button>
        </nav>

        <div>
          {section === "CATEGORIES" ? (
            <CategoryManagementPanel />
          ) : (
            <>
              <div className={s.tabs} role="group" aria-label="Filter status artikel">
                {TABS.map((tab) => {
                  const count = tab.id === "TRASH"
                    ? view === "TRASH" ? total : undefined
                    : counts?.[tab.id.toLowerCase() as "all" | "published" | "draft" | "scheduled"];
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      aria-pressed={view === tab.id}
                      className={s.tab}
                      onClick={() => switchView(tab.id)}
                    >
                      {tab.label}
                      {count !== undefined && <span className={s.tabCount}>{count}</span>}
                    </button>
                  );
                })}
              </div>

              <div className={s.toolbar}>
                <div className={s.filters}>
                  <label className={s.search}>
                    <Search size={15} aria-hidden="true" />
                    <input
                      value={search}
                      onChange={(event) => { setSearch(event.target.value); setPage(1); }}
                      placeholder="Cari judul atau slug"
                      aria-label="Cari artikel"
                    />
                  </label>
                  <select
                    className={s.filter}
                    value={categoryId}
                    onChange={(event) => { setCategoryId(event.target.value); setPage(1); }}
                    aria-label="Filter kategori"
                  >
                    <option value="">Semua kategori</option>
                    {categories?.map((category) => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                </div>
                <div className={s.toolbarMeta}>
                  <span className={s.count}>{total} artikel</span>
                  <span aria-hidden="true">·</span>
                  <span>Urutan: pembaruan terbaru</span>
                </div>
              </div>

              {selected.length > 0 && (
                <div className={s.bulkBar}>
                  <span className={s.bulkLabel}>{selected.length} dipilih</span>
                  <div className={s.bulkActions}>
                    {view === "TRASH" ? (
                      <button className={s.secondary} onClick={() => runBulk("RESTORE")} disabled={bulkAction.isPending}>
                        <RotateCcw size={14} /> Pulihkan
                      </button>
                    ) : (
                      <>
                        {hasPublishable && (
                          <button className={s.secondary} onClick={() => runBulk("PUBLISH")} disabled={bulkAction.isPending}>
                            Terbitkan yang dipilih
                          </button>
                        )}
                        <button className={`${s.secondary} ${s.danger}`} onClick={() => runBulk("TRASH")} disabled={bulkAction.isPending}>
                          <Trash2 size={14} /> Pindahkan ke sampah
                        </button>
                      </>
                    )}
                    <button className={s.textButton} onClick={() => setSelected([])}>Batal</button>
                  </div>
                </div>
              )}

              {activeQuery.isLoading ? (
                <div className={s.skeleton} role="status" aria-live="polite" aria-label="Memuat artikel">
                  {Array.from({ length: 6 }, (_, index) => <div className={s.skeletonRow} key={index} />)}
                </div>
              ) : error ? (
                <div className={s.error} role="alert">
                  <span>{error}</span>
                  <button className={s.secondary} type="button" onClick={() => void activeQuery.refetch()}>
                    <RotateCcw size={14} aria-hidden="true" />
                    Coba lagi
                  </button>
                </div>
              ) : items.length === 0 ? (
                <div className={s.empty}>
                  {query || categoryId
                    ? "Tidak ada artikel yang cocok dengan pencarian ini."
                    : view === "TRASH"
                      ? "Tempat sampah artikel masih kosong."
                      : view === "SCHEDULED"
                        ? "Belum ada artikel yang dijadwalkan."
                        : view === "PUBLISHED"
                          ? "Belum ada artikel yang diterbitkan."
                          : view === "DRAFT"
                            ? "Belum ada draf artikel."
                            : "Belum ada artikel."}
                  {view !== "TRASH" && !query && !categoryId && (
                    <div><Link className={s.emptyAction} to="/artikel/baru">Tulis artikel pertama</Link></div>
                  )}
                </div>
              ) : (
                <>
                  <div className={s.tableWrap}>
                    <table className={s.table}>
                      <thead>
                        <tr>
                          <th><input className={s.rowCheck} type="checkbox" aria-label="Pilih semua artikel" checked={items.length > 0 && selected.length === items.length} onChange={(event) => toggleAll(event.target.checked)} /></th>
                          <th>Artikel</th>
                          <th>Kategori</th>
                          <th>Status</th>
                          <th>Penulis · terakhir diubah</th>
                          <th><span className="sr-only">Aksi</span></th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((post) => {
                          const draft = post.workingDraft;
                          const title = draft ? draft.title || "Tanpa judul" : post.title;
                          const slug = draft ? draft.slug : post.slug;
                          const category = draft ? draft.category : post.category;
                          const featuredImage = draft ? draft.featuredImage : post.featuredImage;
                          const status = rowStatus(post, view);
                          const scheduledAt = draft?.scheduledAt;
                          return (
                            <tr className={s.row} data-selected={selected.includes(post.id)} key={post.id}>
                              <td>
                                <input className={s.rowCheck} type="checkbox" aria-label={`Pilih ${title}`} checked={selected.includes(post.id)} onChange={(event) => toggleOne(post.id, event.target.checked)} />
                              </td>
                              <td>
                                <div className={s.articleCell}>
                                  <div className={s.thumbFrame}>
                                    {featuredImage ? (
                                      <img className={s.thumb} src={mediaUrl(featuredImage, "thumb")} alt={featuredImage.alt || ""} />
                                    ) : (
                                      <div className={`${s.thumb} ${s.noThumb}`} role="img" aria-label="Belum ada gambar utama">
                                        <ImageIcon size={16} aria-hidden="true" />
                                      </div>
                                    )}
                                  </div>
                                  <div className={s.articleText}>
                                    <Link className={s.articleTitle} to={`/artikel/${post.id}`}>{title || "Tanpa judul"}</Link>
                                    <div className={s.articleMeta}>
                                      <span className={s.slug}>/artikel/{slug}</span>
                                      {draft && post.status === "PUBLISHED" && <span className={s.categoryTag}>· Ada perubahan draf</span>}
                                    </div>
                                    <span className={s.mobileMeta}>
                                      {[category?.name, status.label, draft?.updatedBy?.name ?? post.author?.name, formatTanggal(draft?.updatedAt ?? post.publishedAt ?? post.createdAt), scheduledAt ? `${formatJadwal(scheduledAt)} WIB` : null].filter(Boolean).join(" · ")}
                                    </span>
                                  </div>
                                </div>
                              </td>
                              <td className={s.mutedCell}>{category?.name ?? "—"}</td>
                              <td>
                                <span className={`${s.status} ${status.className}`}>
                                  <span className={s.statusDot} aria-hidden="true" />{status.label}
                                </span>
                                {scheduledAt && post.status === "PUBLISHED" && (
                                  <span className={s.secondaryLine}>Pembaruan {formatJadwal(scheduledAt)} WIB</span>
                                )}
                              </td>
                              <td>
                                <span className={s.lastEdited}>{draft?.updatedBy?.name ?? post.author?.name ?? "—"}</span>
                                <span className={s.secondaryLine}>
                                  {draft ? `Diubah ${formatTanggal(draft.updatedAt)}` : post.publishedAt ? `Terbit ${formatTanggal(post.publishedAt)}` : `Dibuat ${formatTanggal(post.createdAt)}`}
                                </span>
                              </td>
                              <td>
                                {view === "TRASH" ? (
                                  <button className={s.iconButton} title="Pulihkan artikel" onClick={() => runOne(post.id, "RESTORE")} aria-label={`Pulihkan ${title}`}>
                                    <RotateCcw size={15} />
                                  </button>
                                ) : (
                                  <Link className={s.iconButton} title="Ubah artikel" to={`/artikel/${post.id}`} aria-label={`Ubah ${title}`}>
                                    <FileText size={15} />
                                  </Link>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <footer className={s.footer}>
                    <span>{total === 0 ? "0 artikel" : `${(page - 1) * 20 + 1}–${Math.min(page * 20, total)} dari ${total} artikel`}</span>
                    <div className={s.pager}>
                      <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1}>Sebelumnya</button>
                      <button type="button" onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={page >= totalPages}>Berikutnya</button>
                    </div>
                  </footer>
                </>
              )}

              {bulkAction.isPending && (
                <span className="sr-only" role="status"><LoaderCircle className="animate-spin" /> Memproses artikel yang dipilih</span>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

import { SelectControl } from "@/components/ui/SelectControl";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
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
  useSavePostCategory,
  useTrashPosts,
  type PostListSort,
  type Post,
} from "@/features/posts/usePosts";
import { mediaUrl } from "@/features/media/useMedia";
import { getApiErrorMessage } from "@/lib/api";
import { CategoryManagementPanel } from "./CategoryManagementPanel";
import s from "./PostListPage.module.css";

type View = "ALL" | "PUBLISHED" | "DRAFT" | "SCHEDULED" | "TRASH";

const TABS: { id: View; label: string }[] = [
  { id: "ALL", label: "Semua" },
  { id: "PUBLISHED", label: "Terbit" },
  { id: "DRAFT", label: "Draf" },
  { id: "SCHEDULED", label: "Terjadwal" },
  { id: "TRASH", label: "Sampah" },
];

type CategoryOption = { id: string; name: string };

function PostCategoryDropdown({
  options,
  selectedIds,
  label,
  disabled,
  saving,
  onSelect,
}: {
  options: CategoryOption[];
  selectedIds: string[];
  label: string;
  disabled: boolean;
  saving: boolean;
  onSelect: (ids: string[]) => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const [draftIds, setDraftIds] = useState(selectedIds);
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<"top" | "bottom">("bottom");
  const [alignment, setAlignment] = useState<"start" | "end">("start");
  const [menuMaxHeight, setMenuMaxHeight] = useState(280);
  const selectedNames = options.filter((option) => selectedIds.includes(option.id)).map((option) => option.name);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        window.requestAnimationFrame(() => triggerRef.current?.focus());
      } else if (event.key === "Tab") {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function openMenu() {
    if (disabled || saving) return;
    const triggerRect = triggerRef.current?.getBoundingClientRect();
    if (triggerRect) {
      const tableRect = rootRef.current?.closest("[data-article-table]")?.getBoundingClientRect();
      const menuHeight = Math.min(options.length * 36 + 60, 320, window.innerHeight * 0.5);
      const lowerBoundary = Math.min(window.innerHeight - 12, tableRect?.bottom ?? window.innerHeight);
      const upperBoundary = Math.max(12, tableRect?.top ?? 0);
      const belowSpace = lowerBoundary - triggerRect.bottom - 7;
      const aboveSpace = triggerRect.top - upperBoundary - 7;
      const opensBelow = belowSpace >= menuHeight || belowSpace >= aboveSpace;
      setPlacement(opensBelow ? "bottom" : "top");
      setMenuMaxHeight(Math.max(96, Math.min(menuHeight, opensBelow ? belowSpace : aboveSpace)));
      const menuWidth = Math.min(260, window.innerWidth - 32);
      setAlignment(triggerRect.left + Math.max(triggerRect.width, menuWidth) > window.innerWidth - 12 ? "end" : "start");
    }
    setDraftIds(selectedIds);
    setOpen(true);
  }

  function closeMenu(restoreFocus = false) {
    setOpen(false);
    if (restoreFocus) window.requestAnimationFrame(() => triggerRef.current?.focus());
  }

  function toggleCategory(id: string, checked: boolean) {
    setDraftIds((current) => checked
      ? [...new Set([...current, id])]
      : current.filter((categoryId) => categoryId !== id));
  }

  const changed = draftIds.length !== selectedIds.length || draftIds.some((id) => !selectedIds.includes(id));

  return (
    <div
      className={s.categoryControl}
      ref={rootRef}
      data-open={open}
      data-saving={saving}
      data-placement={placement}
      data-align={alignment}
    >
      <button
        ref={triggerRef}
        type="button"
        className={s.categoryTrigger}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-busy={saving}
        aria-label={label}
        disabled={disabled || saving}
        onClick={() => open ? closeMenu() : openMenu()}
        title={saving ? "Menyimpan kategori..." : "Ubah kategori"}
      >
        <span className={s.categoryTriggerLabel}>
          {selectedNames.length === 0 ? "Tanpa kategori" : selectedNames.length === 1 ? selectedNames[0] : `${selectedNames.length} kategori`}
        </span>
        {saving ? <LoaderCircle className={s.categorySpinner} size={15} aria-hidden="true" /> : null}
      </button>
      {open && (
        <div
          className={s.categoryMenu}
          id={menuId}
          role="dialog"
          aria-label={label}
          style={{ maxHeight: menuMaxHeight }}
        >
          <div className={s.categoryOptions}>
            {options.map((option) => (
              <label className={s.categoryOption} key={option.id}>
                <input
                  type="checkbox"
                  checked={draftIds.includes(option.id)}
                  onChange={(event) => toggleCategory(option.id, event.target.checked)}
                />
                <span className={s.categoryOptionLabel}>{option.name}</span>
              </label>
            ))}
          </div>
          <div className={s.categoryMenuActions}>
            <button type="button" onClick={() => closeMenu(true)}>Batal</button>
            <button
              type="button"
              className={s.categoryMenuSave}
              disabled={!changed}
              onClick={() => {
                closeMenu(true);
                if (changed) onSelect(draftIds);
              }}
            >Simpan</button>
          </div>
        </div>
      )}
    </div>
  );
}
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
  const [publishedYear, setPublishedYear] = useState("");
  const [sortBy, setSortBy] = useState<PostListSort>("UPDATED_DESC");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const { data: categories } = useCategories();
  const effectiveSort: PostListSort =
    view === "ALL" || view === "PUBLISHED" ? sortBy : "UPDATED_DESC";
  const postsQuery = usePosts(
    page,
    categoryId,
    query,
    view === "TRASH" ? "ALL" : view,
    section === "ARTICLES" && view !== "TRASH",
    view === "PUBLISHED" && publishedYear ? Number(publishedYear) : undefined,
    effectiveSort,
  );
  const trashQuery = useTrashPosts(
    page,
    categoryId,
    query,
    section === "ARTICLES" && view === "TRASH",
  );
  const bulkAction = useBulkPostAction();
  const savePostCategory = useSavePostCategory();
  const [categoryOverrides, setCategoryOverrides] = useState<Record<string, string[]>>({});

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
  const sortLabel = effectiveSort === "UPDATED_DESC"
    ? "Terakhir diubah"
    : effectiveSort === "PUBLISHED_DESC"
      ? "Terbit terbaru"
      : "Terbit terlama";

  function switchSection(next: "ARTICLES" | "CATEGORIES") {
    const nextParams = new URLSearchParams(searchParams);
    if (next === "CATEGORIES") nextParams.set("tab", "kategori");
    else nextParams.delete("tab");
    setSearchParams(nextParams);
  }

  useEffect(() => {
    setSelected([]);
  }, [view, page, categoryId, query, publishedYear, effectiveSort]);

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

  async function updatePostCategory(post: Post, nextCategoryIds: string[]) {
    setCategoryOverrides((current) => ({ ...current, [post.id]: nextCategoryIds }));
    try {
      await savePostCategory.mutateAsync({
        id: post.id,
        categoryIds: nextCategoryIds,
      });
      toast.success(
        post.status === "PUBLISHED"
          ? "Kategori disimpan ke draf. Versi publik tetap tayang."
          : "Kategori draf diperbarui.",
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setCategoryOverrides((current) => {
        const next = { ...current };
        delete next[post.id];
        return next;
      });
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
                  <SelectControl
                    className={s.filter}
                    value={categoryId}
                    onChange={(event) => { setCategoryId(event.target.value); setPage(1); }}
                    aria-label="Filter kategori"
                  >
                    <option value="">Semua kategori</option>
                    {categories?.map((category) => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </SelectControl>
                  {(view === "ALL" || view === "PUBLISHED") && (
                    <SelectControl
                      className={s.sortControl}
                      value={sortBy}
                      onChange={(event) => {
                        setSortBy(event.target.value as PostListSort);
                        setPage(1);
                      }}
                      iconOnly
                      triggerIcon={sortBy === "PUBLISHED_ASC"
                        ? <ArrowUpNarrowWide size={17} />
                        : <ArrowDownWideNarrow size={17} />}
                      aria-label={`Urutkan artikel. Urutan saat ini: ${sortLabel}`}
                      title={`Urutkan artikel: ${sortLabel}`}
                    >
                      <option value="UPDATED_DESC">Terakhir diubah</option>
                      <option value="PUBLISHED_DESC">Terbit terbaru</option>
                      <option value="PUBLISHED_ASC">Terbit terlama</option>
                    </SelectControl>
                  )}
                  {view === "PUBLISHED" && (
                    <SelectControl
                      className={s.filter}
                      value={publishedYear}
                      onChange={(event) => {
                        setPublishedYear(event.target.value);
                        setPage(1);
                      }}
                      aria-label="Filter tahun terbit"
                    >
                      <option value="">Semua tahun terbit</option>
                      {postsQuery.data?.meta.years.map((year) => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </SelectControl>
                  )}
                </div>
                <div className={s.toolbarMeta}>
                  <span className={s.count}>{total} artikel</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Urutan: {view === "TRASH"
                      ? "terbaru dipindahkan"
                      : sortLabel.toLocaleLowerCase("id-ID")}
                  </span>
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
                  <div className={s.tableWrap} data-article-table>
                    <table className={s.table}>
                      <thead>
                        <tr>
                          <th><input className={s.rowCheck} type="checkbox" aria-label="Pilih semua artikel" checked={items.length > 0 && selected.length === items.length} onChange={(event) => toggleAll(event.target.checked)} /></th>
                          <th>Artikel</th>
                          <th>Kategori</th>
                          <th>Status</th>
                          <th>Penulis · terakhir diubah · tanggal terbit</th>
                          <th><span className="sr-only">Aksi</span></th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((post) => {
                          const draft = post.workingDraft;
                          const title = draft ? draft.title || "Tanpa judul" : post.title;
                          const slug = draft ? draft.slug : post.slug;
                          const articleCategories = draft
                            ? draft.categories ?? (draft.category ? [draft.category] : [])
                            : post.categories ?? (post.category ? [post.category] : []);
                          const selectedCategoryIds = Object.prototype.hasOwnProperty.call(categoryOverrides, post.id)
                            ? categoryOverrides[post.id]
                            : articleCategories.map((category) => category.id);
                          const selectedCategoryName = (categories ?? articleCategories)
                            .filter((category) => selectedCategoryIds.includes(category.id))
                            .map((category) => category.name)
                            .join(", ") || "Tanpa kategori";
                          const categoryOptions: CategoryOption[] = (categories ?? articleCategories)
                            .map(({ id, name }) => ({ id, name }));
                          const featuredImage = draft ? draft.featuredImage : post.featuredImage;
                          const status = rowStatus(post, view);
                          const scheduledAt = draft?.scheduledAt;
                          const savingCategory = savePostCategory.isPending
                            && savePostCategory.variables?.id === post.id;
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
                                      {[
                                        selectedCategoryName,
                                        status.label,
                                        draft?.updatedBy?.name ?? post.author?.name,
                                        `Terakhir diubah ${formatTanggal(draft?.updatedAt ?? post.updatedAt)}`,
                                        post.publishedAt ? `Tanggal terbit ${formatTanggal(post.publishedAt)}` : "Belum pernah terbit",
                                        scheduledAt ? `${formatJadwal(scheduledAt)} WIB` : null,
                                      ].filter(Boolean).join(" · ")}
                                    </span>
                                  </div>
                                </div>
                              </td>
                              <td>
                                {view === "TRASH" ? (
                                  <span className={s.mutedCell}>{articleCategories.map((category) => category.name).join(", ") || "—"}</span>
                                ) : (
                                  <PostCategoryDropdown
                                    options={categoryOptions}
                                    selectedIds={selectedCategoryIds}
                                    label={`Kategori untuk ${title}`}
        disabled={!categories || categories.length === 0 || (savePostCategory.isPending && !savingCategory)}
                                    saving={savingCategory}
                                    onSelect={(ids) => { void updatePostCategory(post, ids); }}
                                  />
                                )}
                              </td>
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
                                  Terakhir diubah {formatTanggal(draft?.updatedAt ?? post.updatedAt)}
                                </span>
                                <span className={s.secondaryLine}>
                                  {post.publishedAt ? `Tanggal terbit ${formatTanggal(post.publishedAt)}` : "Belum pernah terbit"}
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

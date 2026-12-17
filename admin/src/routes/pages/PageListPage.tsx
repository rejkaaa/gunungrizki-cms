import { useMemo, useRef, useState, type DragEvent } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ChevronDown,
  CornerDownRight,
  EyeOff,
  ExternalLink,
  FileText,
  FolderTree,
  GripVertical,
  Link2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import {
  usePages,
  usePublishedPageNavigation,
  useDeletePage,
  useReorderPageMenuItems,
  type HeaderMenuPosition,
  type ExternalMenuLinkSummary,
  type PageSummary,
  useRemoveExternalMenuLink,
  useRemoveStaticMenuLink,
  useStaticMenuLinkCatalog,
  type StaticMenuLinkCatalogItem,
  type StaticMenuLinkSummary,
} from "@/features/pages/usePages";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { MenuGroupDialog } from "./MenuGroupDialog";
import { StaticMenuLinkDialog } from "./StaticMenuLinkDialog";
import { ExternalMenuLinkDialog } from "./ExternalMenuLinkDialog";
import styles from "./PageListPage.module.css";
import {
  menuScopeForPage,
  movePageInMenuOrder,
  type MenuOrderScope,
} from "./page-menu-order";
import { buildHeaderPreview } from "./header-preview";

type PageRow = { kind: "page"; page: PageSummary; isChild: boolean };
type StaticLinkRow = {
  kind: "static-link";
  group: PageSummary;
  link: StaticMenuLinkSummary;
};
type ExternalLinkRow = {
  kind: "external-link";
  group: PageSummary;
  link: ExternalMenuLinkSummary;
};
type ListRow = PageRow | StaticLinkRow | ExternalLinkRow;
type DropIndicator = { key: string; position: "before" | "after" | "inside" };

const HEADER_POSITION_LABELS: Record<HeaderMenuPosition, string> = {
  BEFORE_PROFILE: "Sebelum Profil",
  AFTER_PROFILE: "Setelah Profil",
  AFTER_PRODUCTS: "Setelah Produk",
  AFTER_ARTICLES: "Setelah Artikel",
  AFTER_REPORTS: "Setelah Laporan",
};

export function PageListPage() {
  const {
    data: pages,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = usePages();
  const {
    data: publishedNavigation,
    isLoading: isLoadingPublishedNavigation,
    isError: isPublishedNavigationError,
  } = usePublishedPageNavigation();
  const deletePage = useDeletePage();
  const reorderPageMenuItems = useReorderPageMenuItems();
  const removeStaticLink = useRemoveStaticMenuLink();
  const removeExternalLink = useRemoveExternalMenuLink();
  const {
    data: staticLinkCatalog = [],
    isLoading: isLoadingStaticLinks,
  } = useStaticMenuLinkCatalog();
  const confirm = useConfirm();
  const [staticLinkDialog, setStaticLinkDialog] = useState<{
    groupId: string | null;
    headerPosition: HeaderMenuPosition | null;
    order: number;
    link?: StaticMenuLinkCatalogItem;
  } | null>(null);
  const [externalMenuLinkDialog, setExternalMenuLinkDialog] = useState<{
    group: PageSummary;
    order: number;
    link?: ExternalMenuLinkSummary;
  } | null>(null);
  const [menuGroupDialog, setMenuGroupDialog] = useState<{
    group?: PageSummary;
  } | null>(null);
  const draggedPageId = useRef<string | null>(null);
  const [activeDragPageId, setActiveDragPageId] = useState<string | null>(null);
  const [dropIndicator, setDropIndicator] = useState<DropIndicator | null>(null);

  const groups = useMemo(
    () => (pages ?? []).filter((page) => page.isMenuGroup),
    [pages],
  );
  const assignedKeys = useMemo(
    () => new Set((pages ?? []).flatMap((page) => (page.staticLinks ?? []).map((link) => link.key))),
    [pages],
  );
  const rootStaticLinks = useMemo(
    () => staticLinkCatalog.filter((link) => !link.groupId),
    [staticLinkCatalog],
  );

  function findPage(id: string) {
    return (pages ?? [])
      .flatMap((page) => [page, ...(page.children ?? [])])
      .find((page) => page.id === id);
  }

  function canDropOnPage(dragged: PageSummary, target: PageSummary) {
    if (dragged.id === target.id) return false;
    if (target.parentId) return Boolean(dragged.parentId);
    if (dragged.parentId) return true;
    if (!dragged.isMenuGroup) return true;
    return target.isMenuGroup &&
      (dragged.headerPosition ?? "AFTER_PROFILE") ===
        (target.headerPosition ?? "AFTER_PROFILE");
  }

  function getPageDropPosition(
    event: DragEvent<HTMLTableRowElement>,
    dragged: PageSummary,
    target: PageSummary,
  ): DropIndicator["position"] | null {
    if (dragged.parentId && !target.parentId) return "inside";

    const rect = event.currentTarget.getBoundingClientRect();
    const relativeY = (event.clientY - rect.top) / rect.height;
    const isRootPageIntoParent =
      !dragged.parentId && !dragged.isMenuGroup && !target.parentId;

    if (isRootPageIntoParent) {
      const overCenter = relativeY >= 0.28 && relativeY <= 0.72;
      if (overCenter) {
        return (dragged.children?.length ?? 0) === 0 ? "inside" : null;
      }
      if (target.isMenuGroup) return null;
      return relativeY < 0.28 ? "before" : "after";
    }

    return relativeY < 0.5 ? "before" : "after";
  }

  function beginPageDrag(event: DragEvent<HTMLButtonElement>, page: PageSummary) {
    if (reorderPageMenuItems.isPending) {
      event.preventDefault();
      return;
    }
    draggedPageId.current = page.id;
    setActiveDragPageId(page.id);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", page.id);
  }

  function finishPageDrag() {
    draggedPageId.current = null;
    setActiveDragPageId(null);
    setDropIndicator(null);
  }

  function getDraggedPage() {
    return draggedPageId.current ? findPage(draggedPageId.current) : undefined;
  }

  function handlePageDragOver(event: DragEvent<HTMLTableRowElement>, target: PageSummary) {
    const dragged = getDraggedPage();
    if (!dragged || !canDropOnPage(dragged, target)) {
      setDropIndicator(null);
      return;
    }
    const position = getPageDropPosition(event, dragged, target);
    if (!position) {
      setDropIndicator(null);
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setDropIndicator({
      key: `page:${target.id}`,
      position,
    });
  }

  function handleStaticChildDragOver(
    event: DragEvent<HTMLTableRowElement>,
    linkId: string,
    linkKind: "static" | "external" = "static",
  ) {
    if (!getDraggedPage()?.parentId) {
      setDropIndicator(null);
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    const rect = event.currentTarget.getBoundingClientRect();
    setDropIndicator({
      key: `${linkKind}-child:${linkId}`,
      position: event.clientY < rect.top + rect.height / 2 ? "before" : "after",
    });
  }

  function handleStaticRootDragOver(
    event: DragEvent<HTMLTableRowElement>,
    link: StaticMenuLinkCatalogItem,
  ) {
    const dragged = getDraggedPage();
    if (
      !dragged?.isMenuGroup ||
      dragged.parentId ||
      !link.id ||
      !link.headerPosition ||
      (dragged.headerPosition ?? "AFTER_PROFILE") !== link.headerPosition
    ) {
      setDropIndicator(null);
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    const rect = event.currentTarget.getBoundingClientRect();
    setDropIndicator({
      key: `static-root:${link.key}`,
      position: event.clientY < rect.top + rect.height / 2 ? "before" : "after",
    });
  }

  async function persistMenuMove(
    page: PageSummary,
    targetScope: MenuOrderScope,
    anchorKey?: string,
    side: "before" | "after" = "after",
  ) {
    const updates = movePageInMenuOrder({
      page,
      pages: pages ?? [],
      catalog: staticLinkCatalog,
      targetScope,
      anchorKey,
      side,
    });
    if (updates.length === 0) return;
    try {
      await reorderPageMenuItems.mutateAsync(updates);
      const newParentId = targetScope.kind === "children" ? targetScope.parentId : null;
      toast.success(page.parentId !== newParentId
        ? `"${page.title}" dipindahkan ke induk baru`
        : "Urutan tampil diperbarui");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      finishPageDrag();
    }
  }

  function handlePageDrop(event: DragEvent<HTMLTableRowElement>, target: PageSummary) {
    const dragged = getDraggedPage();
    if (!dragged || !canDropOnPage(dragged, target)) return;
    const position = getPageDropPosition(event, dragged, target);
    if (!position) return;
    event.preventDefault();
    event.stopPropagation();

    if (position === "inside") {
      void persistMenuMove(dragged, { kind: "children", parentId: target.id });
      return;
    }
    const targetScope = dragged.parentId
      ? { kind: "children" as const, parentId: target.parentId! }
      : menuScopeForPage(target);
    void persistMenuMove(dragged, targetScope, `PAGE:${target.id}`, position);
  }

  function handleStaticChildDrop(
    event: DragEvent<HTMLTableRowElement>,
    groupId: string,
    link: StaticMenuLinkSummary,
  ) {
    event.preventDefault();
    event.stopPropagation();
    const dragged = getDraggedPage();
    if (!dragged?.parentId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const side = event.clientY < rect.top + rect.height / 2 ? "before" : "after";
    void persistMenuMove(
      dragged,
      { kind: "children", parentId: groupId },
      `STATIC_LINK:${link.id}`,
      side,
    );
  }

  function handleExternalChildDrop(
    event: DragEvent<HTMLTableRowElement>,
    groupId: string,
    link: ExternalMenuLinkSummary,
  ) {
    event.preventDefault();
    event.stopPropagation();
    const dragged = getDraggedPage();
    if (!dragged?.parentId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const side = event.clientY < rect.top + rect.height / 2 ? "before" : "after";
    void persistMenuMove(
      dragged,
      { kind: "children", parentId: groupId },
      `EXTERNAL_LINK:${link.id}`,
      side,
    );
  }

  function handleStaticRootDrop(
    event: DragEvent<HTMLTableRowElement>,
    link: StaticMenuLinkCatalogItem,
  ) {
    event.preventDefault();
    event.stopPropagation();
    const dragged = getDraggedPage();
    if (
      !dragged?.isMenuGroup ||
      dragged.parentId ||
      !link.id ||
      !link.headerPosition ||
      (dragged.headerPosition ?? "AFTER_PROFILE") !== link.headerPosition
    ) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const side = event.clientY < rect.top + rect.height / 2 ? "before" : "after";
    void persistMenuMove(
      dragged,
      { kind: "header-position", position: link.headerPosition },
      `STATIC_LINK:${link.id}`,
      side,
    );
  }

  function handleRootDropOver(event: DragEvent<HTMLDivElement>) {
    if (!getDraggedPage()?.parentId) {
      setDropIndicator(null);
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setDropIndicator({ key: "root-drop", position: "inside" });
  }

  function handleRootDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const dragged = getDraggedPage();
    if (!dragged?.parentId) return;
    void persistMenuMove(dragged, { kind: "root-pages" });
  }

  async function handleDelete(page: PageSummary) {
    const jumlahAnak = page.children?.length ?? 0;
    const jumlahLinkStatis = page.staticLinks?.length ?? 0;
    const jumlahTautanEksternal = page.externalLinks?.length ?? 0;

    if (page.isMenuGroup && (jumlahAnak > 0 || jumlahLinkStatis > 0 || jumlahTautanEksternal > 0)) {
      toast.error("Pindahkan semua sub-halaman dan tautan sebelum menghapus grup menu.");
      return;
    }

    const setuju = await confirm({
      judul: "Hapus halaman",
      pesan:
        jumlahAnak > 0 && !page.isMenuGroup
          ? `"${page.title}" akan dihapus. ${jumlahAnak} sub-halaman akan naik menjadi halaman tingkat atas.`
          : `"${page.title}" akan dipindahkan ke tempat sampah.`,
      teksSetuju: "Hapus",
      berbahaya: true,
    });

    if (!setuju) return;

    try {
      const res = await deletePage.mutateAsync(page.id);
      toast.success(res.data.message);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function handleRemoveStaticLink(group: PageSummary, link: StaticMenuLinkSummary) {
    const setuju = await confirm({
      judul: "Lepas link statis",
      pesan: `"${link.label}" akan dilepas dari grup ${group.title}, lalu kembali ke menu asal dengan label aslinya.`,
      teksSetuju: "Lepas link",
    });
    if (!setuju) return;
    try {
      const res = await removeStaticLink.mutateAsync({ groupId: group.id, linkId: link.id });
      toast.success(res.data.message);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function handleRemoveExternalLink(group: PageSummary, link: ExternalMenuLinkSummary) {
    const setuju = await confirm({
      judul: "Hapus tautan eksternal",
      pesan: `"${link.label}" akan dihapus dari grup ${group.title}.`,
      teksSetuju: "Hapus tautan",
      berbahaya: true,
    });
    if (!setuju) return;
    try {
      const res = await removeExternalLink.mutateAsync({ groupId: group.id, linkId: link.id });
      toast.success(res.data.message);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  const totalPages =
    pages?.reduce(
      (total, page) => total + 1 + (page.children?.length ?? 0) + (page.staticLinks?.length ?? 0) + (page.externalLinks?.length ?? 0),
      0,
    ) ?? 0;
  const totalItems = totalPages + rootStaticLinks.length;
  const publishedPages =
    pages?.reduce(
      (total, page) =>
        total +
        Number(page.status === "PUBLISHED") +
        (page.children?.filter((child) => child.status === "PUBLISHED").length ?? 0) +
        (page.status === "PUBLISHED" ? (page.staticLinks?.length ?? 0) + (page.externalLinks?.length ?? 0) : 0),
      0,
    ) ?? 0;
  const publishedItems = publishedPages + rootStaticLinks.length;
  const draftPages = totalItems - publishedItems;

  const rows: ListRow[] = pages?.flatMap((page) => {
    const children: ListRow[] = [
      ...(page.children ?? []).map((child): PageRow => ({ kind: "page", page: child, isChild: true })),
      ...(page.staticLinks ?? []).map((link): StaticLinkRow => ({ kind: "static-link", group: page, link })),
      ...(page.externalLinks ?? []).map((link): ExternalLinkRow => ({ kind: "external-link", group: page, link })),
    ];
    children.sort((a, b) => {
      const orderA = a.kind === "page" ? a.page.order : a.link.order;
      const orderB = b.kind === "page" ? b.page.order : b.link.order;
      const titleA = a.kind === "page" ? a.page.title : a.link.label;
      const titleB = b.kind === "page" ? b.page.title : b.link.label;
      return orderA - orderB || titleA.localeCompare(titleB, "id-ID");
    });
    return [{ kind: "page", page, isChild: false } as PageRow, ...children];
  }) ?? [];

  const [filterTab, setFilterTab] = useState<"all" | "published" | "draft" | "groups">("all");
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const isFiltering = filterTab !== "all" || normalizedQuery !== "";
  const visibleRows = rows.filter((row) => {
    const title = row.kind === "page" ? row.page.title : row.link.label;
    const path = row.kind === "page" ? row.page.slug : "";
    if (normalizedQuery && !`${title} ${path}`.toLowerCase().includes(normalizedQuery)) return false;
    if (filterTab === "all") return true;
    if (row.kind !== "page") return filterTab === "published";
    if (filterTab === "groups") return row.page.isMenuGroup;
    return row.page.status === (filterTab === "published" ? "PUBLISHED" : "DRAFT");
  });
  const tabCounts = {
    all: rows.length,
    published: rows.filter((row) => row.kind !== "page" || row.page.status === "PUBLISHED").length,
    draft: rows.filter((row) => row.kind === "page" && row.page.status === "DRAFT").length,
    groups: rows.filter((row) => row.kind === "page" && row.page.isMenuGroup).length,
  };

  function openNewStaticLink(group: PageSummary) {
    const orders = [
      ...(group.children ?? []).map((child) => child.order),
      ...(group.staticLinks ?? []).map((link) => link.order),
      ...(group.externalLinks ?? []).map((link) => link.order),
    ];
    setStaticLinkDialog({ groupId: group.id, headerPosition: null, order: Math.max(0, ...orders) + 1 });
  }

  function openNewExternalLink(group: PageSummary) {
    const orders = [
      ...(group.children ?? []).map((child) => child.order),
      ...(group.staticLinks ?? []).map((link) => link.order),
      ...(group.externalLinks ?? []).map((link) => link.order),
    ];
    setExternalMenuLinkDialog({ group, order: Math.max(0, ...orders) + 1 });
  }

  const headerPreview = useMemo(() => {
    const notes: { key: string; title: string; text: string }[] = [];
    [...(pages ?? [])]
      .forEach((page) => {
        if (page.isMenuGroup && page.status !== "PUBLISHED") {
          notes.push({
            key: page.id,
            title: page.title,
            text: "disembunyikan dari menu (draf).",
          });
          return;
        }
        const publishedChildren =
          (page.children ?? []).filter((child) => child.status === "PUBLISHED").length +
          (page.staticLinks?.length ?? 0) +
          (page.externalLinks?.length ?? 0);
        if (page.isMenuGroup && publishedChildren === 0) {
          notes.push({
            key: page.id,
            title: page.title,
            text: "tampil sebagai label saja karena belum ada item anak yang terbit.",
          });
        }
      });
    return { shown: buildHeaderPreview(publishedNavigation), notes };
  }, [pages, publishedNavigation]);

  return (
    <section className={`pages-index ${styles.pageList}`} aria-labelledby="pages-index-title">
      <header className="pages-index-header">
        <div className="pages-index-heading">
          <h1 id="pages-index-title">Pages</h1>
          <p>Kelola halaman, grup menu, dan link bawaan yang tampil di situs.</p>
        </div>
        <div className="pages-index-header-actions">
          <button type="button" onClick={() => setMenuGroupDialog({})} className="pages-index-create is-secondary">
            <FolderTree size={16} aria-hidden="true" />
            Create menu group
          </button>
          <Link to="/halaman/baru" className="pages-index-create">
            <Plus size={16} aria-hidden="true" />
            Create page
          </Link>
        </div>
      </header>

      <div className={styles.layout}>
      <div className={styles.sheet}>
      <div className="pages-index-summary" aria-label="Page summary">
        <span><strong>{totalItems}</strong> items</span>
        <span><i className="pages-index-summary-dot is-published" />{publishedItems} published</span>
        <span><i className="pages-index-summary-dot is-draft" />{draftPages} drafts</span>
      </div>

      <div className={styles.filterBar}>
        <div className={styles.filterTabs} role="tablist" aria-label="Filter pages">
          {([["all", "All"], ["published", "Published"], ["draft", "Draft"], ["groups", "Menu groups"]] as const).map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={filterTab === key} className={`${styles.filterTab} ${filterTab === key ? styles.filterTabOn : ""}`} onClick={() => setFilterTab(key)}>
              {label} <span>{tabCounts[key]}</span>
            </button>
          ))}
        </div>
        <label className={styles.searchField}>
          <Search size={16} aria-hidden="true" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari judul atau alamat" aria-label="Cari halaman" />
        </label>
      </div>
      {isFiltering && (
        <p className={styles.filterNote}>{visibleRows.length === 0 ? "Tidak ada halaman yang cocok. " : ""}Urutan tidak bisa diubah saat filter atau pencarian aktif.</p>
      )}

      {isError && (
        <div className="pages-index-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <p>{getApiErrorMessage(error)}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="pages-index-retry"
          >
            <RefreshCw size={14} className={isFetching ? "is-spinning" : ""} aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {(isLoading || isLoadingStaticLinks || (pages?.length ?? 0) > 0 || rootStaticLinks.length > 0) && (
        <div className="pages-index-list-heading">
          <div>
            <h2>Navigation structure</h2>
          <p>Seret pegangannya: jatuhkan di tepi atas atau bawah untuk mengurutkan, atau di tengah baris induk untuk menjadikannya sub-halaman.</p>
          </div>
          <span className="pages-index-result-count">
            {isLoading || isLoadingStaticLinks ? "…" : totalItems} <small>items</small>
          </span>
        </div>
      )}

      {isLoading || isLoadingStaticLinks ? (
        <div className="pages-index-table-wrap" role="status" aria-label="Loading pages">
          <table className="pages-index-table" aria-hidden="true">
            <thead>
              <tr><th>Title</th><th>Status</th><th>Order</th><th /></tr>
            </thead>
            <tbody>
              {[0, 1, 2, 3].map((row) => (
                <tr key={row} className="pages-index-skeleton-row">
                  <td><span /><span /></td><td><span /></td><td><span /></td><td><span /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <span className="sr-only">Loading pages...</span>
        </div>
      ) : pages?.length === 0 && rootStaticLinks.length === 0 ? (
        <div className="pages-index-empty">
          <span className="pages-index-empty-icon"><FileText size={22} aria-hidden="true" /></span>
          <h2>No pages yet</h2>
          <p>Buat halaman berkonten atau grup menu untuk mengatur navigasi website.</p>
          <Link to="/halaman/baru" className="pages-index-empty-link">
            <Plus size={16} aria-hidden="true" /> Create your first page
          </Link>
          <button type="button" onClick={() => setMenuGroupDialog({})} className="pages-index-empty-link is-secondary">
            <Plus size={16} aria-hidden="true" /> Create menu group
          </button>
        </div>
      ) : pages && (pages.length > 0 || rootStaticLinks.length > 0) ? (
        <>
        {activeDragPageId && findPage(activeDragPageId)?.parentId && (
          <div
            className={`pages-index-root-drop ${dropIndicator?.key === "root-drop" ? "is-active" : ""}`}
            onDragOver={handleRootDropOver}
            onDrop={handleRootDrop}
          >
            Drop here to make this a top-level page
          </div>
        )}
        <div className="pages-index-table-wrap">
          <table className="pages-index-table">
            <caption className="sr-only">Website page list</caption>
            <thead>
              <tr>
                <th scope="col">Title</th>
                <th scope="col">Status / Position</th>
                <th scope="col">Order</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => row.kind === "page" ? (
                  <tr
                    key={`page-${row.page.id}`}
                    className={`pages-index-row ${row.isChild ? "is-child" : ""} ${row.page.isMenuGroup ? "is-menu-group" : ""} ${activeDragPageId === row.page.id ? "is-drag-source" : ""} ${dropIndicator?.key === `page:${row.page.id}` ? `is-drop-${dropIndicator.position}` : ""}`}
                    onDragOver={(event) => handlePageDragOver(event, row.page)}
                    onDrop={(event) => handlePageDrop(event, row.page)}
                  >
                    <td>
                      <div className="pages-index-page-title">
                        <button
                          type="button"
                          className="pages-index-drag-handle"
                          draggable={!reorderPageMenuItems.isPending && !isFiltering}
                          onDragStart={(event) => beginPageDrag(event, row.page)}
                          onDragEnd={finishPageDrag}
                          aria-label={`Drag ${row.page.title} to reorder or move`}
                          title="Drag to reorder or move"
                          disabled={reorderPageMenuItems.isPending || isFiltering}
                        >
                          <GripVertical size={16} aria-hidden="true" />
                        </button>
                        {row.isChild && <CornerDownRight size={15} aria-hidden="true" />}
                        <span className={`pages-index-item-icon ${row.page.isMenuGroup ? "is-group" : ""}`} aria-hidden="true">
                          {row.page.isMenuGroup ? <FolderTree size={15} /> : <FileText size={15} />}
                        </span>
                        <div>
                          <p>
                            {row.page.title}
                            {row.page.isMenuGroup && <small className="pages-index-kind">Menu group</small>}
                          </p>
                          <span>{row.page.isMenuGroup ? "No URL" : `/${row.page.slug}`}</span>
                          {row.page.isMenuGroup && (
                            (row.page.children?.length ?? 0) > 0 ||
                            (row.page.staticLinks?.length ?? 0) > 0 ||
                            (row.page.externalLinks?.length ?? 0) > 0
                          ) && (
                            <small className="pages-index-delete-note">
                              Move all child items before deleting this group
                            </small>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="pages-index-status-cell">
                        <span className={`pages-index-status ${row.page.status === "PUBLISHED" ? "is-published" : "is-draft"}`}>
                          <i />{row.page.status === "PUBLISHED" ? "Published" : "Draft"}
                        </span>
                        {row.page.isMenuGroup && (
                          <small className="pages-index-location">
                            {HEADER_POSITION_LABELS[row.page.headerPosition ?? "AFTER_PROFILE"]}
                          </small>
                        )}
                      </div>
                    </td>
                    <td className="pages-index-order">{row.page.order}</td>
                    <td>
                      <div className="pages-index-actions">
                        {row.page.isMenuGroup && (
                          <Link
                            to={`/halaman/baru?parentId=${row.page.id}`}
                            className="pages-index-action"
                            aria-label={`Add child page to ${row.page.title}`}
                            title="Add child page"
                          >
                            <Plus size={16} aria-hidden="true" />
                          </Link>
                        )}
                        {row.page.isMenuGroup && (
                          <button
                            type="button"
                            onClick={() => openNewStaticLink(row.page)}
                            className="pages-index-action"
                            aria-label={`Add static link to ${row.page.title}`}
                            title="Add static link"
                          >
                            <Link2 size={16} aria-hidden="true" />
                          </button>
                        )}
                        {row.page.isMenuGroup && (
                          <button
                            type="button"
                            onClick={() => openNewExternalLink(row.page)}
                            className="pages-index-action"
                            aria-label={`Add external link to ${row.page.title}`}
                            title="Add external link"
                          >
                            <ExternalLink size={16} aria-hidden="true" />
                          </button>
                        )}
                        {row.page.isMenuGroup ? (
                          <button
                            type="button"
                            onClick={() => setMenuGroupDialog({ group: row.page })}
                            className="pages-index-action"
                            aria-label={`Edit menu group ${row.page.title}`}
                            title="Edit menu group"
                          >
                            <Pencil size={16} aria-hidden="true" />
                          </button>
                        ) : (
                          <Link
                            to={`/halaman/${row.page.id}`}
                            className="pages-index-action"
                            aria-label={`Edit page ${row.page.title}`}
                            title="Edit"
                          >
                            <Pencil size={16} aria-hidden="true" />
                          </Link>
                        )}
                        {(() => {
                          const groupHasChildren = row.page.isMenuGroup &&
                            ((row.page.children?.length ?? 0) > 0 ||
                              (row.page.staticLinks?.length ?? 0) > 0 ||
                              (row.page.externalLinks?.length ?? 0) > 0);
                          return (
                        <button
                          type="button"
                          onClick={() => void handleDelete(row.page)}
                          disabled={groupHasChildren}
                          className="pages-index-action is-delete"
                          aria-label={
                            groupHasChildren
                              ? `Move all child items from ${row.page.title} before deleting`
                              : `Delete ${row.page.isMenuGroup ? "menu group" : "page"} ${row.page.title}`
                          }
                          title={groupHasChildren
                            ? "Move all child items first"
                            : "Delete"}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                          );
                        })()}
                      </div>
                    </td>
                  </tr>
                ) : row.kind === "static-link" ? (
                  <tr
                    key={`static-${row.link.id}`}
                    className={`pages-index-row is-child ${dropIndicator?.key === `static-child:${row.link.id}` ? `is-drop-${dropIndicator.position}` : ""}`}
                    onDragOver={(event) => handleStaticChildDragOver(event, row.link.id)}
                    onDrop={(event) => handleStaticChildDrop(event, row.group.id, row.link)}
                  >
                    <td>
                      <div className="pages-index-page-title">
                        <CornerDownRight size={15} aria-hidden="true" />
                        <span className="pages-index-item-icon is-link" aria-hidden="true"><Link2 size={14} /></span>
                        <div>
                          <p>{row.link.label}<small className="pages-index-kind">Static link</small></p>
                          <span>{row.link.href}</span>
                          <small className="pages-index-delete-note">Inside {row.group.title}; fixed URL</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`pages-index-status ${row.group.status === "PUBLISHED" ? "is-published" : "is-draft"}`}>
                          <i />{row.group.status === "PUBLISHED" ? "Follows group · Published" : "Follows group · Draft"}
                      </span>
                    </td>
                    <td className="pages-index-order">{row.link.order}</td>
                    <td>
                      <div className="pages-index-actions">
                        <button
                          type="button"
                          onClick={() => setStaticLinkDialog({ groupId: row.group.id, headerPosition: null, order: row.link.order, link: row.link })}
                          className="pages-index-action"
                          aria-label={`Edit static link ${row.link.label}`}
                          title="Edit label, order, or group"
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRemoveStaticLink(row.group, row.link)}
                          disabled={removeStaticLink.isPending}
                          className="pages-index-action is-delete"
                          aria-label={`Remove static link ${row.link.label} from ${row.group.title}`}
                          title="Remove and return to original menu"
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr
                    key={`external-${row.link.id}`}
                    className={`pages-index-row is-child ${dropIndicator?.key === `external-child:${row.link.id}` ? `is-drop-${dropIndicator.position}` : ""}`}
                    onDragOver={(event) => handleStaticChildDragOver(event, row.link.id, "external")}
                    onDrop={(event) => handleExternalChildDrop(event, row.group.id, row.link)}
                  >
                    <td>
                      <div className="pages-index-page-title">
                        <CornerDownRight size={15} aria-hidden="true" />
                        <span className="pages-index-item-icon is-link" aria-hidden="true">
                          <ExternalLink size={14} />
                        </span>
                        <div>
                          <p>{row.link.label}<small className="pages-index-kind">External link</small></p>
                          <span>{row.link.href}</span>
                          <small className="pages-index-delete-note">Dibuka di tab baru · di dalam {row.group.title}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`pages-index-status ${row.group.status === "PUBLISHED" ? "is-published" : "is-draft"}`}>
                        <i />{row.group.status === "PUBLISHED" ? "Follows group · Published" : "Follows group · Draft"}
                      </span>
                    </td>
                    <td className="pages-index-order">{row.link.order}</td>
                    <td>
                      <div className="pages-index-actions">
                        <button
                          type="button"
                          onClick={() => setExternalMenuLinkDialog({ group: row.group, order: row.link.order, link: row.link })}
                          className="pages-index-action"
                          aria-label={`Edit external link ${row.link.label}`}
                          title="Edit title, URL, or order"
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRemoveExternalLink(row.group, row.link)}
                          disabled={removeExternalLink.isPending}
                          className="pages-index-action is-delete"
                          aria-label={`Delete external link ${row.link.label}`}
                          title="Delete external link"
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              {rootStaticLinks.length > 0 && (
                <>
                  <tr className="pages-index-section-row">
                    <td colSpan={4}>Navigation static links</td>
                  </tr>
                  {rootStaticLinks.map((link) => (
                    <tr
                      key={`static-root-${link.key}`}
                      className={`pages-index-row ${dropIndicator?.key === `static-root:${link.key}` ? `is-drop-${dropIndicator.position}` : ""}`}
                      onDragOver={(event) => handleStaticRootDragOver(event, link)}
                      onDrop={(event) => handleStaticRootDrop(event, link)}
                    >
                      <td>
                        <div className="pages-index-page-title">
                          <span className="pages-index-item-icon is-link" aria-hidden="true"><Link2 size={14} /></span>
                          <div>
                            <p>{link.label}<small className="pages-index-kind">Static link</small></p>
                            <span>{link.href}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="pages-index-status is-published">
                          <i />
                          {link.headerPosition
                            ? HEADER_POSITION_LABELS[link.headerPosition]
                            : "Products dropdown"}
                        </span>
                      </td>
                      <td className="pages-index-order">{link.order}</td>
                      <td>
                        <div className="pages-index-actions">
                          <button
                            type="button"
                            onClick={() => setStaticLinkDialog({
                              groupId: null,
                              headerPosition: link.headerPosition,
                              order: link.order,
                              link,
                            })}
                            className="pages-index-action"
                            aria-label={`Edit position and order for ${link.label}`}
                            title="Edit position and order"
                          >
                            <Pencil size={16} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>
        </>
      ) : null}
      </div>
      <aside className={styles.side}>
        <div className={styles.card}>
          <h2>Header preview</h2>
          <p>Susunan dan isi mengikuti navigasi terbit di website. Klik menu berpanah untuk melihat tautan anak.</p>
          <nav className={styles.hdr} aria-label="Pratinjau menu header">
            <span className={styles.hdrLogo} aria-hidden="true" />
            {isLoadingPublishedNavigation ? (
              <span className={styles.previewStatus} role="status">Memuat menu terbit…</span>
            ) : isPublishedNavigationError ? (
              <span className={styles.previewStatus} role="status">Pratinjau menu tidak tersedia.</span>
            ) : (
              headerPreview.shown.map((item) => (
                item.children?.length ? (
                  <details key={item.key} className={styles.hdrMenu}>
                    <summary className={styles.hdrItem}>
                      {item.label}
                      <ChevronDown size={12} aria-hidden="true" />
                    </summary>
                    <ul className={styles.hdrDropdown}>
                      {item.children.map((child) => (
                        <li key={child.key}>{child.label}</li>
                      ))}
                    </ul>
                  </details>
                ) : (
                  <span key={item.key} className={styles.hdrItem}>{item.label}</span>
                )
              ))
            )}
          </nav>
          {headerPreview.notes.length > 0 && (
            <ul className={styles.hidden}>
              {headerPreview.notes.map((note) => (
                <li key={note.key}>
                  <EyeOff size={15} aria-hidden="true" />
                  <span><strong>{note.title}</strong> {note.text}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={styles.card}>
          <h2>Aturan singkat</h2>
          <p>Grup tanpa anak terbit tampil sebagai label saja. Begitu ada anak terbit, grup menjadi dropdown. Status grup mengatur menu, status tiap halaman mengatur akses URL.</p>
        </div>
      </aside>
      </div>
      {staticLinkDialog && (
        <StaticMenuLinkDialog
          groups={groups}
          catalog={staticLinkCatalog}
          assignedKeys={assignedKeys}
          initialGroupId={staticLinkDialog.groupId}
          initialHeaderPosition={staticLinkDialog.headerPosition}
          initialOrder={staticLinkDialog.order}
          link={staticLinkDialog.link}
          onClose={() => setStaticLinkDialog(null)}
        />
      )}
      {externalMenuLinkDialog && (
        <ExternalMenuLinkDialog
          key={externalMenuLinkDialog.link?.id ?? `new-${externalMenuLinkDialog.group.id}`}
          group={externalMenuLinkDialog.group}
          link={externalMenuLinkDialog.link}
          initialOrder={externalMenuLinkDialog.order}
          onClose={() => setExternalMenuLinkDialog(null)}
        />
      )}
      {menuGroupDialog && (
        <MenuGroupDialog
          key={menuGroupDialog.group?.id ?? "new"}
          group={menuGroupDialog.group}
          onClose={() => setMenuGroupDialog(null)}
        />
      )}
    </section>
  );
}

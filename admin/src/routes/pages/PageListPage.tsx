import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CornerDownRight,
  FileText,
  Link2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  usePages,
  useDeletePage,
  type PageSummary,
  useRemoveStaticMenuLink,
  useStaticMenuLinkCatalog,
  type StaticMenuLinkSummary,
} from "@/features/pages/usePages";
import { getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { StaticMenuLinkDialog } from "./StaticMenuLinkDialog";

type PageRow = { kind: "page"; page: PageSummary; isChild: boolean };
type StaticLinkRow = {
  kind: "static-link";
  group: PageSummary;
  link: StaticMenuLinkSummary;
};
type ListRow = PageRow | StaticLinkRow;

export function PageListPage() {
  const {
    data: pages,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = usePages();
  const deletePage = useDeletePage();
  const removeStaticLink = useRemoveStaticMenuLink();
  const { data: staticLinkCatalog = [] } = useStaticMenuLinkCatalog();
  const confirm = useConfirm();
  const [staticLinkDialog, setStaticLinkDialog] = useState<{
    groupId: string;
    order: number;
    link?: StaticMenuLinkSummary;
  } | null>(null);

  const groups = useMemo(
    () => (pages ?? []).filter((page) => page.isMenuGroup),
    [pages],
  );
  const assignedKeys = useMemo(
    () => new Set((pages ?? []).flatMap((page) => (page.staticLinks ?? []).map((link) => link.key))),
    [pages],
  );

  async function handleDelete(page: PageSummary) {
    const jumlahAnak = page.children?.length ?? 0;
    const jumlahLinkStatis = page.staticLinks?.length ?? 0;

    if (page.isMenuGroup && (jumlahAnak > 0 || jumlahLinkStatis > 0)) {
      toast.error("Pindahkan semua sub-halaman dan link statis sebelum menghapus grup menu.");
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

  const totalPages =
    pages?.reduce(
      (total, page) => total + 1 + (page.children?.length ?? 0) + (page.staticLinks?.length ?? 0),
      0,
    ) ?? 0;
  const publishedPages =
    pages?.reduce(
      (total, page) =>
        total +
        Number(page.status === "PUBLISHED") +
        (page.children?.filter((child) => child.status === "PUBLISHED").length ?? 0) +
        (page.status === "PUBLISHED" ? (page.staticLinks?.length ?? 0) : 0),
      0,
    ) ?? 0;
  const draftPages = totalPages - publishedPages;

  const rows: ListRow[] = pages?.flatMap((page) => {
    const children: ListRow[] = [
      ...(page.children ?? []).map((child): PageRow => ({ kind: "page", page: child, isChild: true })),
      ...(page.staticLinks ?? []).map((link): StaticLinkRow => ({ kind: "static-link", group: page, link })),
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

  function openNewStaticLink(group: PageSummary) {
    const orders = [
      ...(group.children ?? []).map((child) => child.order),
      ...(group.staticLinks ?? []).map((link) => link.order),
    ];
    setStaticLinkDialog({ groupId: group.id, order: orders.length ? Math.max(...orders) + 1 : 0 });
  }

  return (
    <section className="pages-index" aria-labelledby="pages-index-title">
      <header className="pages-index-header">
        <div className="pages-index-heading">
          <p className="pages-index-eyebrow">Konten website</p>
          <h1 id="pages-index-title">Halaman</h1>
          <p>Halaman statis dan grup navigasi yang ditampilkan di situs.</p>
        </div>
        <div className="pages-index-header-actions">
          <Link to="/halaman/baru" className="pages-index-create">
            <Plus size={17} aria-hidden="true" />
            Buat halaman
          </Link>
          <Link to="/halaman/baru?type=menu-group" className="pages-index-create is-secondary">
            <Plus size={17} aria-hidden="true" />
            Buat grup menu
          </Link>
        </div>
      </header>

      <div className="pages-index-summary" aria-label="Ringkasan halaman">
        <span><strong>{totalPages}</strong> item</span>
        <span><i className="pages-index-summary-dot is-published" />{publishedPages} terbit</span>
        <span><i className="pages-index-summary-dot is-draft" />{draftPages} draf</span>
      </div>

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
            Coba lagi
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="pages-index-table-wrap" role="status" aria-label="Memuat halaman">
          <table className="pages-index-table" aria-hidden="true">
            <thead>
              <tr><th>Judul</th><th>Status</th><th>Urutan</th><th /></tr>
            </thead>
            <tbody>
              {[0, 1, 2, 3].map((row) => (
                <tr key={row} className="pages-index-skeleton-row">
                  <td><span /><span /></td><td><span /></td><td><span /></td><td><span /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <span className="sr-only">Memuat halaman...</span>
        </div>
      ) : pages?.length === 0 ? (
        <div className="pages-index-empty">
          <span className="pages-index-empty-icon"><FileText size={22} aria-hidden="true" /></span>
          <h2>Belum ada halaman</h2>
          <p>Buat halaman berkonten atau grup menu untuk mengatur navigasi website.</p>
          <Link to="/halaman/baru" className="pages-index-empty-link">
            <Plus size={16} aria-hidden="true" /> Buat halaman pertama
          </Link>
          <Link to="/halaman/baru?type=menu-group" className="pages-index-empty-link is-secondary">
            <Plus size={16} aria-hidden="true" /> Buat grup menu
          </Link>
        </div>
      ) : pages && pages.length > 0 ? (
        <div className="pages-index-table-wrap">
          <table className="pages-index-table">
            <caption className="sr-only">Daftar halaman website</caption>
            <thead>
              <tr>
                <th scope="col">Judul</th>
                <th scope="col">Status</th>
                <th scope="col">Urutan</th>
                <th scope="col"><span className="sr-only">Aksi</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => row.kind === "page" ? (
                  <tr key={`page-${row.page.id}`} className={`pages-index-row ${row.isChild ? "is-child" : ""}`}>
                    <td>
                      <div className="pages-index-page-title">
                        {row.isChild && <CornerDownRight size={15} aria-hidden="true" />}
                        <div>
                          <p>
                            {row.page.title}
                            {row.page.isMenuGroup && <small className="pages-index-kind">Grup menu</small>}
                          </p>
                          <span>{row.page.isMenuGroup ? "Tanpa URL" : `/${row.page.slug}`}</span>
                          {row.page.isMenuGroup && ((row.page.children?.length ?? 0) > 0 || (row.page.staticLinks?.length ?? 0) > 0) && (
                            <small className="pages-index-delete-note">
                              Pindahkan sub-halaman dan link statis sebelum menghapus grup
                            </small>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`pages-index-status ${row.page.status === "PUBLISHED" ? "is-published" : "is-draft"}`}>
                        <i />{row.page.status === "PUBLISHED" ? "Terbit" : "Draf"}
                      </span>
                    </td>
                    <td className="pages-index-order">{row.page.order}</td>
                    <td>
                      <div className="pages-index-actions">
                        {row.page.isMenuGroup && (
                          <Link
                            to={`/halaman/baru?parentId=${row.page.id}`}
                            className="pages-index-action"
                            aria-label={`Tambah sub-halaman di grup ${row.page.title}`}
                            title="Tambah sub-halaman"
                          >
                            <Plus size={16} aria-hidden="true" />
                          </Link>
                        )}
                        {row.page.isMenuGroup && (
                          <button
                            type="button"
                            onClick={() => openNewStaticLink(row.page)}
                            className="pages-index-action"
                            aria-label={`Tambah link statis ke grup ${row.page.title}`}
                            title="Tambah link statis"
                          >
                            <Link2 size={16} aria-hidden="true" />
                          </button>
                        )}
                        <Link
                          to={`/halaman/${row.page.id}`}
                          className="pages-index-action"
                          aria-label={`Ubah halaman ${row.page.title}`}
                          title="Ubah"
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </Link>
                        {(() => {
                          const groupHasChildren = row.page.isMenuGroup &&
                            ((row.page.children?.length ?? 0) > 0 || (row.page.staticLinks?.length ?? 0) > 0);
                          return (
                        <button
                          type="button"
                          onClick={() => void handleDelete(row.page)}
                          disabled={groupHasChildren}
                          className="pages-index-action is-delete"
                          aria-label={
                            groupHasChildren
                              ? `Pindahkan semua child dari grup ${row.page.title} sebelum menghapus`
                              : `Hapus ${row.page.isMenuGroup ? "grup menu" : "halaman"} ${row.page.title}`
                          }
                          title={groupHasChildren
                            ? "Pindahkan semua child terlebih dahulu"
                            : "Hapus"}
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                          );
                        })()}
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr key={`static-${row.link.id}`} className="pages-index-row is-child">
                    <td>
                      <div className="pages-index-page-title">
                        <CornerDownRight size={15} aria-hidden="true" />
                        <div>
                          <p>{row.link.label}<small className="pages-index-kind">Link statis</small></p>
                          <span>{row.link.href}</span>
                          <small className="pages-index-delete-note">Di dalam {row.group.title}; URL tetap</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`pages-index-status ${row.group.status === "PUBLISHED" ? "is-published" : "is-draft"}`}>
                        <i />{row.group.status === "PUBLISHED" ? "Mengikuti grup · Terbit" : "Mengikuti grup · Draf"}
                      </span>
                    </td>
                    <td className="pages-index-order">{row.link.order}</td>
                    <td>
                      <div className="pages-index-actions">
                        <button
                          type="button"
                          onClick={() => setStaticLinkDialog({ groupId: row.group.id, order: row.link.order, link: row.link })}
                          className="pages-index-action"
                          aria-label={`Ubah link statis ${row.link.label}`}
                          title="Ubah label, urutan, atau grup"
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRemoveStaticLink(row.group, row.link)}
                          disabled={removeStaticLink.isPending}
                          className="pages-index-action is-delete"
                          aria-label={`Lepas link statis ${row.link.label} dari ${row.group.title}`}
                          title="Lepas dan kembalikan ke menu asal"
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {staticLinkDialog && (
        <StaticMenuLinkDialog
          groups={groups}
          catalog={staticLinkCatalog}
          assignedKeys={assignedKeys}
          initialGroupId={staticLinkDialog.groupId}
          initialOrder={staticLinkDialog.order}
          link={staticLinkDialog.link}
          onClose={() => setStaticLinkDialog(null)}
        />
      )}
    </section>
  );
}

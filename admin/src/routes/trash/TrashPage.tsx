import { useState } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock3, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthContext";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import {
  getApiErrorMessage,
  getTrashDocuments,
  getTrashPages,
  getTrashPosts,
  getTrashProducts,
  permanentlyDeleteTrashItem,
  restoreTrashItem,
  type TrashItem,
  type TrashTab,
} from "@/lib/api";
import styles from "./TrashPage.module.css";

const TABS: { key: TrashTab; label: string }[] = [
  { key: "posts", label: "Articles" },
  { key: "pages", label: "Pages" },
  { key: "products", label: "Products" },
  { key: "documents", label: "Documents" },
];

function formatWaktu(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function sisaHari(iso: string) {
  const batas = new Date(iso);
  batas.setDate(batas.getDate() + 30);
  return Math.max(
    0,
    Math.ceil((batas.getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
  );
}

export function TrashPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const confirm = useConfirm();
  const [tab, setTab] = useState<TrashTab>("posts");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const trashQuery = useQuery({
    queryKey: ["trash", tab],
    queryFn: async () => {
      const response = await (
        tab === "posts"
          ? getTrashPosts()
          : tab === "pages"
            ? getTrashPages()
            : tab === "products"
              ? getTrashProducts()
              : getTrashDocuments()
      );
      return response.data;
    },
  });
  const countQueries = useQueries({
    queries: TABS.map((item) => ({
      queryKey: ["trash", item.key],
      queryFn: async () => {
        const response = await (
          item.key === "posts"
            ? getTrashPosts()
            : item.key === "pages"
              ? getTrashPages()
              : item.key === "products"
                ? getTrashProducts()
                : getTrashDocuments()
        );
        return response.data;
      },
    })),
  });
  const tabCounts = Object.fromEntries(
    TABS.map((item, index) => [item.key, countQueries[index].data?.length]),
  ) as Record<TrashTab, number | undefined>;
  const items = trashQuery.data ?? [];
  const loading = trashQuery.isLoading;
  const loadError = trashQuery.isError ? getApiErrorMessage(trashQuery.error) : "";

  async function pulihkan(id: string) {
    setProcessingId(id);
    try {
      await restoreTrashItem(tab, id);
      queryClient.setQueryData<TrashItem[]>(["trash", tab], (current) =>
        (current ?? []).filter((item) => item.id !== id),
      );
      toast.success("Item berhasil dipulihkan");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setProcessingId(null);
    }
  }

  async function hapusPermanen(item: TrashItem) {
    if (user?.role !== "ADMIN" || processingId) return;

    const nama = item.title ?? item.name ?? item.filename ?? "item ini";
    const setuju = await confirm({
      judul: "Delete permanently?",
      pesan: `“${nama}” akan dihapus permanen dan tidak dapat dipulihkan.`,
      teksSetuju: "Delete permanently",
      berbahaya: true,
    });

    if (!setuju) return;

    setProcessingId(item.id);
    try {
      await permanentlyDeleteTrashItem(tab, item.id);
      if (tab === "documents") {
        queryClient.invalidateQueries({ queryKey: ["document-categories"] });
        queryClient.invalidateQueries({ queryKey: ["documents"] });
      }
      queryClient.setQueryData<TrashItem[]>(["trash", tab], (current) =>
        (current ?? []).filter((value) => value.id !== item.id),
      );
      toast.success("Item dihapus permanen");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.workspace}>
        <header className={styles.header}>
          <div className={styles.headerCopy}>
            <h1>Trash</h1>
            <p>Pulihkan konten yang terhapus sebelum masa simpannya berakhir.</p>
          </div>
          <aside className={styles.retention} aria-label="Item retention">
            <span className={styles.retentionIcon} aria-hidden="true"><Clock3 size={18} /></span>
            <span className={styles.retentionCopy}>
              <strong>30 <span>days</span></strong>
              <span>masa simpan sebelum dihapus otomatis</span>
            </span>
          </aside>
        </header>

        <nav className={styles.tabs} role="tablist" aria-label="Deleted item types">
          {TABS.map((item) => (
            <button
              key={item.key}
              id={`trash-tab-${item.key}`}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              aria-controls="trash-panel"
              onClick={() => setTab(item.key)}
              className={styles.tab}
            >
              {item.label}
              {tabCounts[item.key] !== undefined && (
                <span className={styles.tabCount}>{tabCounts[item.key]}</span>
              )}
            </button>
          ))}
        </nav>

        <section
          id="trash-panel"
          className={styles.directory}
          role="tabpanel"
          aria-labelledby={`trash-tab-${tab}`}
          aria-busy={loading}
        >
          <div className={styles.listHeader}>
            <div className={styles.listHeading}>
              <span className={styles.listIcon} aria-hidden="true"><Trash2 size={17} /></span>
              <div>
                <h2>{TABS.find((item) => item.key === tab)?.label}</h2>
                <p>Item terhapus akan dihapus otomatis setelah 30 hari.</p>
              </div>
            </div>
            {!loading && !loadError && <span className={styles.resultCount}>{items.length} {items.length === 1 ? "item" : "items"}</span>}
          </div>

          {loading && (
            <div className={styles.loadingState} role="status">
              <span className={styles.spinner} aria-hidden="true" />
              Loading trash…
            </div>
          )}

          {!loading && loadError && (
            <div className={styles.errorState} role="alert">
              <div>
                <strong>Unable to load trash</strong>
                <p>{loadError}</p>
              </div>
              <button type="button" onClick={() => void trashQuery.refetch()} className={styles.retryButton}>Retry</button>
            </div>
          )}
          {!loading && !loadError && items.length === 0 && (
            <div className={styles.emptyState}>
              <span className={styles.emptyIcon} aria-hidden="true"><Trash2 size={22} /></span>
              <h3>Trash is empty</h3>
              <p>Item yang dihapus dari bagian ini akan muncul di sini.</p>
            </div>
          )}

          {!loading && !loadError && items.length > 0 && (
            <ul className={styles.itemList}>
              {items.map((item) => {
                const nama = item.title ?? item.name ?? item.filename ?? "Untitled";
                const hariTersisa = sisaHari(item.deletedAt);
                const persenTersisa = Math.max(0, Math.min(100, Math.round((hariTersisa / 30) * 100)));
                const sedangDiproses = processingId === item.id;

                return (
                  <li key={item.id} className={styles.itemRow}>
                    <span className={styles.itemIcon} aria-hidden="true"><Trash2 size={18} /></span>
                    <div className={styles.itemMain}>
                      <div className={styles.itemTitleLine}>
                        <strong className={styles.itemTitle} title={nama}>{nama}</strong>
                        <span className={styles.typeTag}>{TABS.find((entry) => entry.key === tab)?.label}</span>
                      </div>
                      <div className={styles.itemMeta}>
                        {item.year && <span>Year {item.year}</span>}
                        <span>Deleted {formatWaktu(item.deletedAt)}</span>
                      </div>
                      <div className={styles.retentionMeter}>
                        <span
                          className={styles.meterTrack}
                          role="progressbar"
                          aria-label={`${hariTersisa} days of retention remaining`}
                          aria-valuemin={0}
                          aria-valuemax={30}
                          aria-valuenow={hariTersisa}
                        >
                          <span
                            className={hariTersisa <= 3 ? styles.meterUrgent : styles.meterFill}
                            style={{ width: `${persenTersisa}%` }}
                          />
                        </span>
                        <span className={hariTersisa <= 3 ? styles.daysUrgent : styles.daysRemaining}>
                          {hariTersisa === 0 ? "Retention expired" : `${hariTersisa} days left`}
                        </span>
                      </div>
                    </div>
                    <div className={styles.itemActions}>
                      <button
                        type="button"
                        onClick={() => pulihkan(item.id)}
                        disabled={Boolean(processingId)}
                        className={styles.restoreButton}
                      >
                        <RotateCcw size={15} aria-hidden="true" />
                        {sedangDiproses ? "Processing…" : "Restore"}
                      </button>
                      {user?.role === "ADMIN" && (
                        <button
                          type="button"
                          onClick={() => hapusPermanen(item)}
                          disabled={Boolean(processingId)}
                          className={styles.deleteButton}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                          Delete permanently
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

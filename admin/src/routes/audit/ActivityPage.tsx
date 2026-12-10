import { SelectControl } from "@/components/ui/SelectControl";
import { useState } from "react";
import { Download } from "lucide-react";
import {
  useAuditLogs,
  LABEL_AKSI,
  LABEL_ENTITAS,
  type AuditAction,
  type AuditLog,
} from "@/features/audit/useAuditLogs";
import { exportAuditLogs, getApiErrorMessage } from "@/lib/api";
import { toast } from "sonner";
import styles from "./AuditLogPage.module.css";

const CLASS_AKSI: Record<AuditAction, string> = {
  CREATE: styles.actionCreate,
  UPDATE: styles.actionUpdate,
  DELETE: styles.actionDelete,
  LOGIN: styles.actionLogin,
  LOGIN_FAILED: styles.actionLoginFailed,
  RESTORE: styles.actionRestore,
  EXPORT: styles.actionExport,
};

function formatWaktu(iso: string) {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function tanggalHariIni() {
  return new Intl.DateTimeFormat("sv-SE").format(new Date());
}

function tanggalAwalTahun() {
  return `${new Date().getFullYear()}-01-01`;
}

function inisial(nama: string) {
  return nama
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((bagian) => bagian[0])
    .join("")
    .toLocaleUpperCase("id-ID");
}

function keteranganEntitas(log: AuditLog) {
  const entitas = LABEL_ENTITAS[log.entity] ?? log.entity;
  return entitas + (log.ipAddress ? " · " + log.ipAddress : "");
}

export function ActivityPage() {
  const [page, setPage] = useState(1);
  const [entity, setEntity] = useState("");
  const [action, setAction] = useState("");
  const [dari, setDari] = useState(tanggalAwalTahun);
  const [sampai, setSampai] = useState(tanggalHariIni);
  const [sedangEkspor, setSedangEkspor] = useState(false);
  const { data, isLoading, isError, error, refetch } = useAuditLogs({
    page,
    entity,
    action,
  });

  async function unduhCsv() {
    if (!dari || !sampai) {
      toast.error("Tentukan tanggal mulai dan tanggal akhir");
      return;
    }
    if (dari > sampai) {
      toast.error("Tanggal mulai tidak boleh setelah tanggal akhir");
      return;
    }

    setSedangEkspor(true);
    try {
      const response = await exportAuditLogs(dari, sampai);
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `audit-log-${dari}-sd-${sampai}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("Audit log berhasil diekspor");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSedangEkspor(false);
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.workspace}>
        <header className={styles.header}>
          <div>
            <h1>Activity</h1>
            <p>Riwayat perubahan konten dan aktivitas masuk ke dalam sistem.</p>
          </div>
        </header>

        <section
          className={styles.exportPanel}
          aria-labelledby="activity-export-title"
        >
          <div className={styles.exportCopy}>
            <h2 id="activity-export-title">Export activity log</h2>
            <p>
              Unduh riwayat aktivitas sebagai CSV berdasarkan rentang tanggal.
            </p>
          </div>
          <div className={styles.exportFields}>
            <div className={styles.field}>
              <label htmlFor="activity-export-from">From date</label>
              <input
                id="activity-export-from"
                type="date"
                value={dari}
                onChange={(event) => setDari(event.target.value)}
              />
            </div>
            <span className={styles.rangeSeparator} aria-hidden="true">
              to
            </span>
            <div className={styles.field}>
              <label htmlFor="activity-export-to">To date</label>
              <input
                id="activity-export-to"
                type="date"
                value={sampai}
                onChange={(event) => setSampai(event.target.value)}
              />
            </div>
            <button
              type="button"
              onClick={unduhCsv}
              disabled={sedangEkspor}
              className={styles.exportButton}
            >
              <Download size={15} aria-hidden="true" />
              {sedangEkspor ? "Preparing…" : "Export CSV"}
            </button>
          </div>
        </section>

        <section className={styles.directory} aria-label="Activity log">
          <div className={styles.toolbar}>
            <SelectControl
              aria-label="Filter by item"
              value={entity}
              onChange={(event) => {
                setEntity(event.target.value);
                setPage(1);
              }}
              className={styles.filterSelect}
            >
              <option value="">All items</option>
              {Object.entries(LABEL_ENTITAS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </SelectControl>
            <SelectControl
              aria-label="Filter by action"
              value={action}
              onChange={(event) => {
                setAction(event.target.value);
                setPage(1);
              }}
              className={styles.filterSelect}
            >
              <option value="">All actions</option>
              {Object.entries(LABEL_AKSI).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </SelectControl>
            {(entity || action) && (
              <button
                type="button"
                onClick={() => {
                  setEntity("");
                  setAction("");
                  setPage(1);
                }}
                className={styles.clearFilters}
              >
                Clear filters
              </button>
            )}
            {data && (
              <span className={styles.resultCount}>
                {data.meta.total} entries
              </span>
            )}
          </div>

          {isLoading && (
            <div className={styles.loadingState} role="status">
              <span className={styles.spinner} aria-hidden="true" />
              Loading activity log…
            </div>
          )}
          {isError && (
            <div className={styles.errorState} role="alert">
              <div>
                <strong>Unable to load activity log</strong>
                <p>{getApiErrorMessage(error)}</p>
              </div>
              <button
                type="button"
                onClick={() => void refetch()}
                className={styles.retryButton}
              >
                Retry
              </button>
            </div>
          )}
          {!isLoading && !isError && data?.data.length === 0 && (
            <div className={styles.emptyState}>
              <strong>No matching activity</strong>
              <p>Coba hapus penyaring atau pilih objek dan aksi yang lain.</p>
            </div>
          )}

          {!isLoading && !isError && data && data.data.length > 0 && (
            <>
              <div className={styles.tableScroller}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th className={styles.timeHeading}>Time</th>
                      <th className={styles.actionHeading}>Action</th>
                      <th>Details</th>
                      <th className={styles.actorHeading}>User</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.data.map((log) => (
                      <tr key={log.id}>
                        <td className={styles.timeCell}>
                          <time dateTime={log.createdAt}>
                            {formatWaktu(log.createdAt)}
                          </time>
                        </td>
                        <td>
                          <span
                            className={`${styles.actionBadge} ${CLASS_AKSI[log.action]}`}
                          >
                            {LABEL_AKSI[log.action]}
                          </span>
                        </td>
                        <td>
                          <div className={styles.summary}>
                            {log.summary ?? "No details"}
                          </div>
                          <div className={styles.entityMeta}>
                            {keteranganEntitas(log)}
                          </div>
                        </td>
                        <td>
                          <div className={styles.actor}>
                            <span className={styles.avatar} aria-hidden="true">
                              {log.user ? inisial(log.user.name) : "?"}
                            </span>
                            <span className={styles.actorCopy}>
                              <strong>
                                {log.user?.name ?? "Unknown user"}
                              </strong>
                              <span>
                                {log.user?.email ?? "Account unavailable"}
                              </span>
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className={styles.mobileList}>
                {data.data.map((log) => (
                  <li key={log.id} className={styles.mobileItem}>
                    <div className={styles.mobileTop}>
                      <time
                        className={styles.timeCell}
                        dateTime={log.createdAt}
                      >
                        {formatWaktu(log.createdAt)}
                      </time>
                      <span
                        className={`${styles.actionBadge} ${CLASS_AKSI[log.action]}`}
                      >
                        {LABEL_AKSI[log.action]}
                      </span>
                    </div>
                    <div>
                      <div className={styles.summary}>
                        {log.summary ?? "No details"}
                      </div>
                      <div className={styles.entityMeta}>
                        {keteranganEntitas(log)}
                      </div>
                    </div>
                    <div className={styles.mobileBottom}>
                      <div className={`${styles.actor} ${styles.mobileActor}`}>
                        <span className={styles.avatar} aria-hidden="true">
                          {log.user ? inisial(log.user.name) : "?"}
                        </span>
                        <span className={styles.actorCopy}>
                          <strong>{log.user?.name ?? "Unknown user"}</strong>
                          <span>
                            {log.user?.email ?? "Account unavailable"}
                          </span>
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {data && data.meta.totalPages > 1 && (
          <nav
            className={styles.pagination}
            aria-label="Activity pagination"
          >
            <p>
              Page {data.meta.page} of {data.meta.totalPages}
            </p>
            <div className={styles.paginationActions}>
              <button
                type="button"
                onClick={() => setPage((current) => current - 1)}
                disabled={page === 1 || isLoading}
                className={styles.pageButton}
              >
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((current) => current + 1)}
                disabled={page >= data.meta.totalPages || isLoading}
                className={styles.pageButton}
              >
                Next
              </button>
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}

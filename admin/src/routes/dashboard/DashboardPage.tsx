import {
  ArrowRight,
  FileArchive,
  GalleryHorizontal,
  Images,
  Plus,
  RotateCw,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthContext";
import {
  LABEL_AKSI,
  LABEL_ENTITAS,
} from "@/features/audit/useAuditLogs";
import { useDashboard } from "@/features/dashboard/useDashboard";
import { getApiErrorMessage } from "@/lib/api";
import styles from "./DashboardPage.module.css";

function waktuRelatif(iso: string) {
  const tanggal = new Date(iso);
  const selisih = Math.max(0, Date.now() - tanggal.getTime());
  const menit = Math.floor(selisih / 60000);

  if (menit < 1) return "baru saja";
  if (menit < 60) return `${menit} menit lalu`;

  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;

  const hari = Math.floor(jam / 24);
  if (hari < 7) return `${hari} hari lalu`;

  return tanggal.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

type KartuAngkaProps = {
  label: string;
  angka: number;
  to: string;
  hint: string;
  tone?: "published" | "draft";
};

function KartuAngka({ label, angka, to, hint, tone }: KartuAngkaProps) {
  return (
    <Link to={to} className={styles.metric}>
      <span className={styles.metricLabel}>
        <i
          className={`${styles.metricDot} ${tone === "draft" ? styles.metricDotDraft : ""}`}
          aria-hidden="true"
        />
        {label}
      </span>
      <span className={styles.metricValue}>{angka}</span>
      <span className={styles.metricHint}>
        {hint}
        <ArrowRight size={13} aria-hidden="true" />
      </span>
    </Link>
  );
}

function PanelHeader({
  id,
  title,
  detail,
  to,
  linkLabel = "View all",
}: {
  id?: string;
  title: string;
  detail?: string;
  to?: string;
  linkLabel?: string;
}) {
  return (
    <div className={styles.panelHeader}>
      <div>
        <h2 id={id}>{title}</h2>
        {detail && <p>{detail}</p>}
      </div>
      {to && (
        <Link className={styles.panelLink} to={to}>
          {linkLabel}
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

function DashboardSkeleton({ isAdmin }: { isAdmin: boolean }) {
  return (
    <main className={styles.dashboard} aria-busy="true" aria-label="Loading dashboard">
      <DashboardHeader isAdmin={isAdmin} />

      <section className={styles.panel} aria-label="Loading content overview">
        <div className={styles.metricsGrid}>
          {Array.from({ length: 4 }, (_, index) => (
            <div className={styles.metricSkeleton} key={index}>
              <span className={styles.skeletonLabel} />
              <span className={styles.skeletonValue} />
            </div>
          ))}
        </div>
      </section>

      <div className={`${styles.recentGrid} ${!isAdmin ? styles.singleColumn : ""}`}>
        <section className={styles.panel}>
          <PanelHeader id="loading-artikel-terakhir" title="Recent articles" detail="Terakhir diperbarui" />
          <SkeletonRows count={5} />
        </section>
        <div className={styles.stack}>
          {isAdmin && (
            <section className={styles.panel}>
              <PanelHeader id="loading-aktivitas-terakhir" title="Admin activity" detail="Perubahan terbaru di CMS" />
              <SkeletonRows count={4} />
            </section>
          )}
          <section className={styles.panel}>
            <PanelHeader id="loading-aset-situs" title="Site assets" detail="Media, dokumen, dan banner" />
            <div className={styles.assetSkeletons}>
              {Array.from({ length: 3 }, (_, index) => (
                <div className={styles.assetSkeleton} key={index}>
                  <span className={styles.skeletonLabel} />
                  <span className={styles.skeletonValue} />
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function SkeletonRows({ count }: { count: number }) {
  return (
    <div className={styles.skeletonRows}>
      {Array.from({ length: count }, (_, index) => (
        <div className={styles.skeletonRow} key={index}>
          <span className={styles.skeletonRowPrimary} />
          <span className={styles.skeletonRowSecondary} />
        </div>
      ))}
    </div>
  );
}

function DashboardHeader({ isAdmin }: { isAdmin: boolean }) {
  const { user } = useAuth();
  const firstName = user?.name?.trim().split(/\s+/)[0];

  return (
    <header className={styles.header}>
      <div className={styles.welcome}>
        <h1>{firstName ? `Welcome, ${firstName}` : "Dashboard"}</h1>
        <p>Kelola konten dan lihat pembaruan situs dari satu tempat.</p>
        <span className={styles.roleLabel}>
          {isAdmin ? "Administrator" : "Editor"}
        </span>
      </div>
      <div className={styles.headerActions}>
        <Link className={styles.secondaryAction} to="/halaman/baru">
          <Plus size={17} aria-hidden="true" />
          New page
        </Link>
        <Link className={styles.primaryAction} to="/artikel/baru">
          <Plus size={17} aria-hidden="true" />
          New article
        </Link>
      </div>
    </header>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading, isError, error, refetch } = useDashboard();
  const isAdmin = user?.role === "ADMIN";

  if (isLoading) return <DashboardSkeleton isAdmin={isAdmin} />;

  if (isError) {
    return (
      <main className={styles.dashboard}>
        <DashboardHeader isAdmin={isAdmin} />
        <div className={styles.errorPanel} role="alert">
          <div>
            <h2>Unable to load overview</h2>
            <p>{getApiErrorMessage(error)}</p>
          </div>
          <button
            className={styles.retryAction}
            type="button"
            onClick={() => void refetch()}
          >
            <RotateCw size={16} aria-hidden="true" />
            Retry
          </button>
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main className={styles.dashboard}>
        <DashboardHeader isAdmin={isAdmin} />
        <div className={styles.errorPanel} role="status">
          <div>
            <h2>Overview unavailable</h2>
            <p>Coba muat ulang data dashboard.</p>
          </div>
          <button
            className={styles.retryAction}
            type="button"
            onClick={() => void refetch()}
          >
            <RotateCw size={16} aria-hidden="true" />
            Reload
          </button>
        </div>
      </main>
    );
  }

  const { ringkasan, aktivitas, artikelTerbaru } = data;
  const totalArtikel = ringkasan.artikelTerbit + ringkasan.artikelDraf;
  const persenTerbit =
    totalArtikel > 0 ? Math.round((ringkasan.artikelTerbit / totalArtikel) * 100) : 0;

  return (
    <main className={styles.dashboard}>
      <DashboardHeader isAdmin={isAdmin} />

      <section className={styles.panel} aria-labelledby="ringkasan-konten">
        <h2 id="ringkasan-konten" className={styles.srOnly}>
          Content overview
        </h2>
        <div className={styles.metricsGrid}>
          <KartuAngka
            label="Published articles"
            angka={ringkasan.artikelTerbit}
            to="/artikel"
            hint="Lihat artikel"
            tone="published"
          />
          <KartuAngka
            label="Draft articles"
            angka={ringkasan.artikelDraf}
            to="/artikel"
            hint="Lihat draf"
            tone="draft"
          />
          <KartuAngka
            label="Published pages"
            angka={ringkasan.halaman}
            to="/halaman"
            hint="Lihat halaman"
            tone="published"
          />
          <KartuAngka
            label="Published products"
            angka={ringkasan.produk}
            to="/produk"
            hint="Lihat produk"
            tone="published"
          />
        </div>
        {totalArtikel > 0 && (
          <div className={styles.split}>
            <span>
              <b>{persenTerbit}%</b> artikel sudah terbit
            </span>
            <div
              className={styles.splitBar}
              role="img"
              aria-label={`${ringkasan.artikelTerbit} artikel terbit dari ${totalArtikel}`}
            >
              <i style={{ width: `${persenTerbit}%` }} />
            </div>
            <span>
              {ringkasan.artikelTerbit} terbit · {ringkasan.artikelDraf} draf
            </span>
          </div>
        )}
      </section>

      <div className={`${styles.recentGrid} ${!isAdmin ? styles.singleColumn : ""}`}>
        <section className={styles.panel} aria-labelledby="artikel-terakhir">
          <PanelHeader
            id="artikel-terakhir"
            title="Recent articles"
            detail={`${artikelTerbaru.length} artikel terakhir diperbarui`}
            to="/artikel"
            linkLabel="All articles"
          />

          {artikelTerbaru.length === 0 ? (
            <div className={styles.emptyState}>
              <p>Belum ada artikel. Mulai dengan membuat artikel pertama.</p>
              <Link className={styles.emptyAction} to="/artikel/baru">
                <Plus size={15} aria-hidden="true" />
                New article
              </Link>
            </div>
          ) : (
            <ul className={styles.articleList}>
              {artikelTerbaru.map((post) => (
                <li key={post.id}>
                  <Link to={`/artikel/${post.id}`} className={styles.articleRow}>
                    <span className={styles.rowMain}>
                      <span className={styles.rowTitle}>{post.title}</span>
                      <span className={styles.rowMeta}>{waktuRelatif(post.updatedAt)}</span>
                    </span>
                    <span
                      className={`${styles.status} ${
                        post.status === "PUBLISHED" ? styles.published : styles.draft
                      }`}
                    >
                      {post.status === "PUBLISHED" ? "Published" : "Draft"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className={styles.stack}>
          {isAdmin && (
            <section className={styles.panel} aria-labelledby="aktivitas-terakhir">
              <PanelHeader
                id="aktivitas-terakhir"
                title="Admin activity"
                detail={`${Math.min(aktivitas.length, 5)} perubahan terbaru di CMS`}
                to="/aktivitas"
              />

              {aktivitas.length === 0 ? (
                <p className={styles.emptyState}>Belum ada aktivitas tercatat.</p>
              ) : (
                <ul className={styles.activityList}>
                  {aktivitas.slice(0, 5).map((log) => (
                    <li className={styles.activityRow} key={log.id}>
                      <span className={styles.activityTimelineMarker} aria-hidden="true" />
                      <span className={styles.rowMain}>
                        <span className={styles.rowTitle}>
                          {log.summary ?? LABEL_ENTITAS[log.entity] ?? log.entity}
                        </span>
                        <span className={styles.rowMeta}>
                          {LABEL_AKSI[log.action]} · {log.user?.name ?? "Tidak dikenali"} · {waktuRelatif(log.createdAt)}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
          <section className={styles.panel} aria-labelledby="aset-situs">
            <PanelHeader id="aset-situs" title="Site assets" detail="Media, dokumen, dan banner" />
            <ul className={styles.assetList}>
              <AssetLink label="Saved media" count={ringkasan.media} to="/media" icon={Images} />
              <AssetLink label="Published documents" count={ringkasan.dokumen} to="/laporan" icon={FileArchive} />
              <AssetLink label="Active banners" count={ringkasan.sliderAktif} to="/slider" icon={GalleryHorizontal} />
            </ul>
          </section>
        </div>
      </div>
    </main>
  );
}

function AssetLink({
  label,
  count,
  to,
  icon: Icon,
}: {
  label: string;
  count: number;
  to: string;
  icon: typeof Images;
}) {
  return (
    <li>
      <Link className={styles.assetRow} to={to}>
        <span className={styles.assetIcon}>
          <Icon size={16} aria-hidden="true" />
        </span>
        <span>{label}</span>
        <span className={styles.assetCount}>{count}</span>
      </Link>
    </li>
  );
}

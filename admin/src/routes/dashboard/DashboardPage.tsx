import { ArrowRight, Plus, RotateCw } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/features/auth/AuthContext";
import {
  LABEL_AKSI,
  LABEL_ENTITAS,
} from "@/features/audit/useAuditLogs";
import { useDashboard } from "@/features/features/dashboard/useDashboard";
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
  tone?: "published" | "draft";
};

function KartuAngka({ label, angka, to, tone }: KartuAngkaProps) {
  return (
    <Link
      to={to}
      className={`${styles.metric} ${
        tone === "published"
          ? styles.metricPublished
          : tone === "draft"
            ? styles.metricDraft
            : ""
      }`}
    >
      <span className={styles.metricLabel}>{label}</span>
      <span className={styles.metricValue}>
        {angka}
      </span>
      <ArrowRight className={styles.metricArrow} size={16} aria-hidden="true" />
    </Link>
  );
}

function PanelHeader({
  id,
  title,
  detail,
  to,
  linkLabel = "Lihat semua",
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
    <main className={styles.dashboard} aria-busy="true" aria-label="Memuat beranda">
      <DashboardHeader isAdmin={isAdmin} />

      <div className={`${styles.recentGrid} ${!isAdmin ? styles.singleColumn : ""}`}>
        <section className={styles.panel}>
          <PanelHeader id="loading-artikel-terakhir" title="Artikel terbaru" detail="Terakhir diperbarui" />
          <SkeletonRows count={5} />
        </section>
        {isAdmin && (
          <section className={styles.panel}>
            <PanelHeader id="loading-aktivitas-terakhir" title="Aktivitas admin" detail="Perubahan terbaru di CMS" />
            <SkeletonRows count={5} />
          </section>
        )}
      </div>

      <div className={styles.overview}>
        <section className={styles.panel}>
          <PanelHeader
            id="loading-ringkasan-konten"
            title="Ringkasan konten"
            detail="Jumlah konten yang sudah terbit dan draf artikel"
          />
          <div className={styles.metricsGrid}>
            {Array.from({ length: 4 }, (_, index) => (
              <div className={styles.metricSkeleton} key={index}>
                <span className={styles.skeletonLabel} />
                <span className={styles.skeletonValue} />
              </div>
            ))}
          </div>
        </section>

        <section className={styles.panel}>
          <PanelHeader id="loading-aset-situs" title="Aset situs" detail="Media, dokumen, dan banner" />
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
        <h1>{firstName ? `Selamat datang, ${firstName}` : "Beranda"}</h1>
        <p>Kelola konten dan lihat pembaruan situs dari satu tempat.</p>
        <span className={styles.roleLabel}>
          {isAdmin ? "Administrator" : "Editor"}
        </span>
      </div>
      <div className={styles.headerActions}>
        <Link className={styles.secondaryAction} to="/halaman/baru">
          <Plus size={17} aria-hidden="true" />
          Buat halaman
        </Link>
        <Link className={styles.primaryAction} to="/artikel/baru">
          <Plus size={17} aria-hidden="true" />
          Tulis artikel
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
            <h2>Ringkasan belum dapat dimuat</h2>
            <p>{getApiErrorMessage(error)}</p>
          </div>
          <button
            className={styles.retryAction}
            type="button"
            onClick={() => void refetch()}
          >
            <RotateCw size={16} aria-hidden="true" />
            Coba lagi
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
            <h2>Ringkasan belum tersedia</h2>
            <p>Coba muat ulang data dashboard.</p>
          </div>
          <button
            className={styles.retryAction}
            type="button"
            onClick={() => void refetch()}
          >
            <RotateCw size={16} aria-hidden="true" />
            Muat ulang
          </button>
        </div>
      </main>
    );
  }

  const { ringkasan, aktivitas, artikelTerbaru } = data;

  return (
    <main className={styles.dashboard}>
      <DashboardHeader isAdmin={isAdmin} />

      <div className={`${styles.recentGrid} ${!isAdmin ? styles.singleColumn : ""}`}>
        <section className={styles.panel} aria-labelledby="artikel-terakhir">
          <PanelHeader
            id="artikel-terakhir"
            title="Artikel terbaru"
            detail={`${artikelTerbaru.length} artikel terakhir diperbarui`}
            to="/artikel"
            linkLabel="Semua artikel"
          />

          {artikelTerbaru.length === 0 ? (
            <div className={styles.emptyState}>
              <p>Belum ada artikel. Mulai dengan membuat artikel pertama.</p>
              <Link className={styles.emptyAction} to="/artikel/baru">
                <Plus size={15} aria-hidden="true" />
                Tulis artikel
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
                      {post.status === "PUBLISHED" ? "Terbit" : "Draf"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {isAdmin && (
          <section className={styles.panel} aria-labelledby="aktivitas-terakhir">
            <PanelHeader
              id="aktivitas-terakhir"
              title="Aktivitas admin"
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
                    <span className={styles.activityLabel}>{LABEL_AKSI[log.action]}</span>
                    <span className={styles.rowMain}>
                      <span className={styles.rowTitle}>
                        {log.summary ?? LABEL_ENTITAS[log.entity] ?? log.entity}
                      </span>
                      <span className={styles.rowMeta}>
                        {log.user?.name ?? "Tidak dikenali"} · {waktuRelatif(log.createdAt)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>

      <div className={styles.overview}>
        <section className={styles.panel} aria-labelledby="ringkasan-konten">
          <PanelHeader
            id="ringkasan-konten"
            title="Ringkasan konten"
            detail="Jumlah konten terbit dan draf artikel"
          />
          <div className={styles.metricsGrid}>
            <KartuAngka
              label="Artikel terbit"
              angka={ringkasan.artikelTerbit}
              to="/artikel"
              tone="published"
            />
            <KartuAngka
              label="Draf artikel"
              angka={ringkasan.artikelDraf}
              to="/artikel"
              tone="draft"
            />
            <KartuAngka
              label="Halaman terbit"
              angka={ringkasan.halaman}
              to="/halaman"
              tone="published"
            />
            <KartuAngka
              label="Produk terbit"
              angka={ringkasan.produk}
              to="/produk"
              tone="published"
            />
          </div>
        </section>

        <section className={styles.panel} aria-labelledby="aset-situs">
          <PanelHeader id="aset-situs" title="Aset situs" detail="Media, dokumen, dan banner" />
          <ul className={styles.assetList}>
            <AssetLink label="Media tersimpan" count={ringkasan.media} to="/media" />
            <AssetLink label="Dokumen terbit" count={ringkasan.dokumen} to="/laporan" />
            <AssetLink label="Banner aktif" count={ringkasan.sliderAktif} to="/slider" />
          </ul>
        </section>
      </div>
    </main>
  );
}

function AssetLink({ label, count, to }: { label: string; count: number; to: string }) {
  return (
    <li>
      <Link className={styles.assetRow} to={to}>
        <span>{label}</span>
        <span className={styles.assetCount}>{count}</span>
        <ArrowRight className={styles.assetArrow} size={15} aria-hidden="true" />
      </Link>
    </li>
  );
}

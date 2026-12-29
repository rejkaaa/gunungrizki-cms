import { useEffect, useState } from "react";
import { Megaphone, Plus, RotateCcw } from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { mediaUrl } from "@/features/media/useMedia";
import { getApiErrorMessage } from "@/lib/api";
import {
  announcementStatus,
  LEVEL_LABEL,
  STATUS_LABEL,
  useAnnouncements,
  type Announcement,
} from "@/features/announcements/useAnnouncements";
import { AnnouncementForm } from "./AnnouncementForm";
import base from "../sliders/SliderListPage.module.css";
import s from "./AnnouncementsPage.module.css";

const ANGKA = new Intl.NumberFormat("id-ID");
const TANGGAL = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function jadwal(a: Announcement) {
  if (!a.startsAt && !a.endsAt) return "Tanpa batas waktu";
  const mulai = a.startsAt ? `Mulai ${TANGGAL.format(new Date(a.startsAt))}` : "";
  const akhir = a.endsAt ? `Berakhir ${TANGGAL.format(new Date(a.endsAt))}` : "";
  return [mulai, akhir].filter(Boolean).join(" · ");
}

export function AnnouncementsPage() {
  const { user } = useAuth();
  const { data, isLoading, isError, error, refetch } = useAnnouncements();
  const [dipilih, setDipilih] = useState<string | "new" | null>(null);

  const semua = data ?? [];
  const [sekarang, setSekarang] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setSekarang(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const status = (a: Announcement) => announcementStatus(a, sekarang);
  const jumlah = (nama: ReturnType<typeof status>) => semua.filter((a) => status(a) === nama).length;

  const aktifId =
    dipilih === "new"
      ? "new"
      : semua.find((a) => a.id === dipilih)?.id ?? semua[0]?.id ?? null;
  const terpilih = aktifId && aktifId !== "new" ? semua.find((a) => a.id === aktifId) ?? null : null;

  return (
    <main className={base.page} data-ui="announcements-manager">
      <div className={base.workspace}>
        <header className={base.header}>
          <div className={base.headerCopy}>
            <p className={base.eyebrow}>Publishing</p>
            <h1>Announcements</h1>
            <p>Atur pengumuman penting yang tampil sebagai pop-up sekali dan di ikon lonceng pada situs.</p>
          </div>
          <button type="button" className={base.addButton} onClick={() => setDipilih("new")}>
            <Plus size={16} aria-hidden="true" />
            Tambah pengumuman
          </button>
        </header>

        <section className={base.sheet} aria-labelledby="ann-heading">
          <h2 id="ann-heading" className={base.srOnly}>
            Daftar pengumuman
          </h2>
          <div className={base.summary} aria-label="Ringkasan pengumuman">
            <div className={base.summaryItem}>
              <span className={base.summaryLabel}>Total</span>
              <strong>{isLoading ? "—" : ANGKA.format(semua.length)}</strong>
            </div>
            <div className={base.summaryItem}>
              <span className={base.summaryLabel}>Live</span>
              <strong className={base.activeValue}>{isLoading ? "—" : ANGKA.format(jumlah("live"))}</strong>
            </div>
            <div className={base.summaryItem}>
              <span className={base.summaryLabel}>Scheduled</span>
              <strong>{isLoading ? "—" : ANGKA.format(jumlah("scheduled"))}</strong>
            </div>
            <div className={base.summaryItem}>
              <span className={base.summaryLabel}>Hidden / ended</span>
              <strong className={base.hiddenValue}>
                {isLoading ? "—" : ANGKA.format(jumlah("hidden") + jumlah("ended"))}
              </strong>
            </div>
          </div>

          {isLoading && (
            <div className={base.state} role="status" aria-live="polite">
              <span className={base.loadingMark} aria-hidden="true" />
              <p>Memuat pengumuman...</p>
            </div>
          )}

          {isError && (
            <div className={base.state} role="alert">
              <p>{getApiErrorMessage(error)}</p>
              <button type="button" onClick={() => void refetch()} className={base.retryButton}>
                <RotateCcw size={14} aria-hidden="true" />
                Coba lagi
              </button>
            </div>
          )}

          {!isLoading && !isError && semua.length === 0 && aktifId !== "new" && (
            <div className={base.emptyState}>
              <div className={base.emptyIcon}>
                <Megaphone size={22} aria-hidden="true" />
              </div>
              <h3>Belum ada pengumuman</h3>
              <p>Buat pengumuman pertama, misalnya peringatan penipuan atau jam layanan libur.</p>
              <button type="button" className={base.emptyButton} onClick={() => setDipilih("new")}>
                <Plus size={15} aria-hidden="true" />
                Tambah pengumuman
              </button>
            </div>
          )}

          {!isLoading && !isError && (semua.length > 0 || aktifId === "new") && (
            <div className={s.split}>
              <ul className={s.list} aria-label="Daftar pengumuman">
                {aktifId === "new" && (
                  <li>
                    <button type="button" className={s.item} aria-current="true">
                      <span className={s.mark} aria-hidden="true">
                        <Plus size={18} />
                      </span>
                      <span className={s.copy}>
                        <span className={s.title}>Pengumuman baru</span>
                        <span className={s.meta}>Belum disimpan</span>
                      </span>
                    </button>
                  </li>
                )}
                {semua.map((a) => {
                  const st = status(a);
                  return (
                    <li key={a.id}>
                      <button
                        type="button"
                        className={s.item}
                        aria-current={a.id === aktifId ? "true" : undefined}
                        onClick={() => setDipilih(a.id)}
                      >
                        {a.image ? (
                          <img className={s.thumb} src={mediaUrl(a.image, "thumb")} alt="" loading="lazy" />
                        ) : (
                          <span className={`${s.mark} ${s[`mark${a.level}`]}`} aria-hidden="true">
                            <Megaphone size={18} />
                          </span>
                        )}
                        <span className={s.copy}>
                          <span className={s.title}>{a.title}</span>
                          <span className={s.chips}>
                            <span className={`${s.chip} ${s[`lv${a.level}`]}`}>{LEVEL_LABEL[a.level]}</span>
                            <span className={`${s.chip} ${s[`st_${st}`]}`}>{STATUS_LABEL[st]}</span>
                          </span>
                          <span className={s.meta}>{jadwal(a)}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className={s.editor}>
                <AnnouncementForm
                  key={aktifId ?? "kosong"}
                  announcement={terpilih}
                  canDelete={user?.role === "ADMIN"}
                  onSaved={(id) => setDipilih(id)}
                  onDeleted={() => setDipilih(null)}
                  onCancelNew={() => setDipilih(null)}
                />
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

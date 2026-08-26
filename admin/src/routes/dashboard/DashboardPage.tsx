import { Link } from "react-router-dom";
import {
  FileText,
  FileStack,
  Package,
  FileArchive,
  Image,
  GalleryHorizontal,
  Plus,
  ImagePlus,
  ArrowRight,
} from "lucide-react";
import { useAuth } from "@/features/auth/AuthContext";
import { useDashboard } from "@/features/features/dashboard/useDashboard";
import {
  LABEL_AKSI,
  WARNA_AKSI,
  LABEL_ENTITAS,
} from "@/features/audit/useAuditLogs";
import { getApiErrorMessage } from "@/lib/api";

function salam() {
  const jam = new Date().getHours();

  if (jam < 11) return "Selamat pagi";
  if (jam < 15) return "Selamat siang";
  if (jam < 18) return "Selamat sore";
  return "Selamat malam";
}

function waktuRelatif(iso: string) {
  const selisih = Date.now() - new Date(iso).getTime();
  const menit = Math.floor(selisih / 60000);

  if (menit < 1) return "baru saja";
  if (menit < 60) return `${menit} menit lalu`;

  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;

  const hari = Math.floor(jam / 24);
  if (hari < 7) return `${hari} hari lalu`;

  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
type KartuProps = {
  label: string;
  angka: number;
  icon: React.ElementType;
  to: string;
  warna: string;
};

function KartuAngka({ label, angka, icon: Icon, to, warna }: KartuProps) {
  return (
    <Link
      to={to}
      className="group rounded-lg border border-slate-200 bg-white p-4 transition hover:border-brand-300 hover:shadow-sm"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-2xl font-semibold text-slate-800">{angka}</p>
          <p className="mt-0.5 text-sm text-slate-500">{label}</p>
        </div>

        <div className={`rounded-md p-2 ${warna}`}>
          <Icon size={18} />
        </div>
      </div>
    </Link>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading, isError, error } = useDashboard();

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="h-8 w-64 animate-pulse rounded bg-slate-200" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-lg bg-slate-100"
            />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-8">
        <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {getApiErrorMessage(error)}
        </p>
      </div>
    );
  }

  if (!data) return null;

  const { ringkasan, aktivitas, artikelTerbaru } = data;

  return (
    <div className="p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-800">
            {salam()}, {user?.name?.split(" ")[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Ringkasan konten website BPR Gunung Rizki.
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            to="/artikel/baru"
            className="flex items-center gap-2 rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            <Plus size={16} />
            Tulis artikel
          </Link>
          <Link
            to="/media"
            className="flex items-center gap-2 rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            <ImagePlus size={16} />
            Media
          </Link>
        </div>
      </div>

      {/* Kartu angka */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KartuAngka
          label="Artikel terbit"
          angka={ringkasan.artikelTerbit}
          icon={FileText}
          to="/artikel"
          warna="bg-emerald-50 text-emerald-600"
        />
        <KartuAngka
          label="Draf artikel"
          angka={ringkasan.artikelDraf}
          icon={FileText}
          to="/artikel"
          warna="bg-amber-50 text-amber-600"
        />
        <KartuAngka
          label="Halaman"
          angka={ringkasan.halaman}
          icon={FileStack}
          to="/halaman"
          warna="bg-sky-50 text-sky-600"
        />
        <KartuAngka
          label="Media"
          angka={ringkasan.media}
          icon={Image}
          to="/media"
          warna="bg-violet-50 text-violet-600"
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <KartuAngka
          label="Produk"
          angka={ringkasan.produk}
          icon={Package}
          to="/produk"
          warna="bg-slate-100 text-slate-600"
        />
        <KartuAngka
          label="Dokumen"
          angka={ringkasan.dokumen}
          icon={FileArchive}
          to="/laporan"
          warna="bg-slate-100 text-slate-600"
        />
        <KartuAngka
          label="Banner aktif"
          angka={ringkasan.sliderAktif}
          icon={GalleryHorizontal}
          to="/slider"
          warna="bg-slate-100 text-slate-600"
        />
      </div>

      {/* Dua kolom */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Artikel terbaru */}
        <section className="rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <h2 className="text-sm font-semibold text-slate-700">
              Terakhir diubah
            </h2>
            <Link
              to="/artikel"
              className="flex items-center gap-1 text-xs text-brand-600 hover:underline"
            >
              Lihat semua
              <ArrowRight size={13} />
            </Link>
          </div>

          {artikelTerbaru.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">
              Belum ada artikel.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {artikelTerbaru.map((post) => (
                <li key={post.id}>
                  <Link
                    to={`/artikel/${post.id}`}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-slate-800">
                        {post.title}
                      </p>
                      <p className="text-xs text-slate-400">
                        {waktuRelatif(post.updatedAt)}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                        post.status === "PUBLISHED"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700"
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

        {/* Aktivitas — hanya admin */}
        {user?.role === "ADMIN" && (
          <section className="rounded-lg border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-700">
                Aktivitas terakhir
              </h2>
              <Link
                to="/aktivitas"
                className="flex items-center gap-1 text-xs text-brand-600 hover:underline"
              >
                Lihat semua
                <ArrowRight size={13} />
              </Link>
            </div>

            {aktivitas.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-slate-500">
                Belum ada aktivitas tercatat.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {aktivitas.map((log) => (
                  <li key={log.id} className="flex gap-3 px-4 py-3">
                    <span
                      className={`h-fit shrink-0 rounded px-2 py-0.5 text-xs font-medium ${WARNA_AKSI[log.action]}`}
                    >
                      {LABEL_AKSI[log.action]}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-slate-700">
                        {log.summary ?? LABEL_ENTITAS[log.entity] ?? log.entity}
                      </p>
                      <p className="text-xs text-slate-400">
                        {log.user?.name ?? "Tidak dikenali"} &middot;{" "}
                        {waktuRelatif(log.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

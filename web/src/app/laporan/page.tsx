import type { Metadata } from "next";
import { FileText, Download } from "lucide-react";
import { getPublishedDocuments, formatBytes } from "@/lib/api";

export const metadata: Metadata = {
  title: "Laporan",
  description:
    "Laporan tahunan, laporan keuangan, dan publikasi tata kelola BPR Gunung Rizki Pusaka Utama.",
};

const KATEGORI: Record<string, string> = {
  LAPORAN_TAHUNAN: "Laporan Tahunan",
  LAPORAN_KEUANGAN: "Laporan Keuangan",
  GCG: "Tata Kelola Perusahaan",
  KEBERLANJUTAN: "Laporan Keberlanjutan",
  PIAGAM_AUDIT: "Piagam Audit Internal",
  LAINNYA: "Lainnya",
};

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000/api";

export default async function LaporanPage() {
  const perTahun = await getPublishedDocuments();

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-2xl font-bold text-slate-800">Laporan</h1>
      <p className="mt-2 text-slate-600">
        Publikasi laporan keuangan dan tata kelola perusahaan.
      </p>

      {(!perTahun || perTahun.length === 0) && (
        <p className="mt-12 rounded-lg border border-dashed border-slate-300 p-12 text-center text-slate-500">
          Belum ada laporan yang dipublikasikan.
        </p>
      )}

      {perTahun?.map(({ year, documents }) => (
        <section key={year} className="mt-10">
          <h2 className="border-b border-slate-200 pb-2 text-lg font-semibold text-slate-800">
            {year}
          </h2>

          <ul className="mt-4 space-y-2">
            {documents.map((doc) => (
              <li key={doc.id}>
                <a
                  href={`${API}/documents/${doc.id}/download`}
                  className="flex items-center gap-3 rounded-lg border border-slate-200 px-4 py-3 transition hover:border-sky-300 hover:bg-sky-50"
                >
                  <FileText size={20} className="shrink-0 text-sky-700" />

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-slate-800">
                      {doc.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {KATEGORI[doc.category] ?? doc.category} &middot; PDF{" "}
                      {formatBytes(doc.size)}
                    </p>
                  </div>

                  <Download size={18} className="shrink-0 text-slate-400" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

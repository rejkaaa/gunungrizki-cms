import type { Metadata } from "next";
import ArsipBrowser from "@/components/laporan/ArsipBrowser";
import s from "@/components/laporan/Laporan.module.css";
import { getPublishedDocumentArchive } from "@/lib/api";
import { pageMetadata } from "@/lib/site-settings";

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Laporan",
    description:
      "Laporan tahunan, laporan keuangan, dan publikasi tata kelola BPR Gunung Rizki Pusaka Utama.",
    path: "/laporan",
  });
}

export default async function LaporanPage() {
  const archive = await getPublishedDocumentArchive();

  return (
    <div className={s.sheet}>
      <div className={s.in}>
        <h1 className="sr-only">Laporan dan publikasi</h1>
        <ArsipBrowser initial={archive} />
      </div>
    </div>
  );
}
